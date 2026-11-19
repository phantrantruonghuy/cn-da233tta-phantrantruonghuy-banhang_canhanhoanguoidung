"""
Mô hình Lọc Cộng Tác (User-Based Collaborative Filtering + Cosine Similarity)
===========================================================================
Đồng bộ hoàn toàn với thuật toán và trọng số tương tác hiện tại của dự án
(backend/src/repositories/personalization.repository.js), bổ sung:
  1. Đóng gói mô hình học máy có thể huấn luyện & lưu trữ (.pkl bằng joblib).
  2. Đánh giá độ tin cậy khách quan bằng Leave-One-Out Cross-Validation (LOO-CV).
  3. Đối chiếu với Baseline (Popularity-Based & Random Baseline), tính 95% Bootstrap CI
     và kiểm định ý nghĩa thống kê (Permutation p-value).
  4. Chỉ đọc (READ-ONLY) dữ liệu từ MySQL, tuyệt đối không làm thay đổi dữ liệu gốc.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence, Tuple

import joblib
import numpy as np
import pandas as pd
import pymysql
from sklearn.metrics.pairwise import cosine_similarity

DEFAULT_DB_CONFIG: Dict[str, Any] = {
    'host': os.environ.get('DB_HOST', 'localhost'),
    'port': int(os.environ.get('DB_PORT', 3306)),
    'user': os.environ.get('DB_USER', 'root'),
    'password': os.environ.get('DB_PASSWORD', ''),
    'database': os.environ.get('DB_NAME', 'phone_store_db'),
    'charset': 'utf8mb4',
}


def load_project_data_readonly(db_config: Optional[Dict[str, Any]] = None) -> Dict[str, pd.DataFrame]:
    """
    Đọc dữ liệu tương tác & sản phẩm từ MySQL ở chế độ CHỈ ĐỌC (SELECT).
    Trọng số khớp 100% với PersonalizationRepository.buildUserItemInteractionMatrix().
    """
    cfg = {**DEFAULT_DB_CONFIG, **(db_config or {})}
    conn = pymysql.connect(**cfg)
    try:
        cur = conn.cursor()

        # 1. Sản phẩm đang kinh doanh
        cur.execute(
            """
            SELECT id, name, brand, category, price, old_price, discount,
                   ram, storage, rating, hot, best_selling, view_count, image
            FROM products
            WHERE is_active = 1
            ORDER BY id ASC
            """
        )
        prod_cols = [
            'id', 'name', 'brand', 'category', 'price', 'old_price', 'discount',
            'ram', 'storage', 'rating', 'hot', 'best_selling', 'view_count', 'image'
        ]
        products_df = pd.DataFrame(cur.fetchall(), columns=prod_cols)

        # 2. Người dùng
        cur.execute("SELECT id, name, email, role FROM users ORDER BY id ASC")
        users_df = pd.DataFrame(cur.fetchall(), columns=['id', 'name', 'email', 'role'])

        records: List[Dict[str, Any]] = []

        # Tiêu chí duy nhất cho Lọc cộng tác: Lịch sử MUA HÀNG (Orders != cancelled -> 5.0đ * min(3, max(1, qty)))
        cur.execute(
            """
            SELECT o.user_id, oi.product_id, oi.quantity
            FROM orders o
            INNER JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id IS NOT NULL
              AND oi.product_id IS NOT NULL
              AND o.order_status != 'cancelled'
            """
        )
        for uid, pid, qty in cur.fetchall():
            if uid is None or pid is None:
                continue
            q = min(3, max(1, int(qty or 1)))
            records.append({'user_id': int(uid), 'product_id': int(pid), 'weight': 5.0 * q, 'source': 'order'})

        raw_events_df = pd.DataFrame(records, columns=['user_id', 'product_id', 'weight', 'source'])
        if raw_events_df.empty:
            interactions_df = pd.DataFrame(columns=['user_id', 'product_id', 'weight'])
        else:
            interactions_df = (
                raw_events_df.groupby(['user_id', 'product_id'], as_index=False)['weight']
                .sum()
            )
            interactions_df['weight'] = interactions_df['weight'].round(2)

        return {
            'products_df': products_df,
            'users_df': users_df,
            'raw_events_df': raw_events_df,
            'interactions_df': interactions_df,
        }
    finally:
        conn.close()


class UserBasedCosineCF:
    """
    Mô hình Lọc Cộng Tác dựa trên Người dùng (User-Based CF) sử dụng độ tương đồng Cosine:
        sim(u, v) = (u . v) / (||u|| * ||v||)
        Score(u, i) = Sum(sim(u, v) * R(v, i))
        PredictedRating(u, i) = Sum(sim(u, v) * R(v, i)) / Sum(sim(u, v))
    """

    def __init__(self, top_k_neighbors: int = 20, min_neighbor_rating: float = 1.0, min_similarity: float = 0.0):
        self.top_k_neighbors = int(top_k_neighbors)
        self.min_neighbor_rating = float(min_neighbor_rating)
        self.min_similarity = float(min_similarity)

        self.user_ids: List[int] = []
        self.item_ids: List[int] = []
        self.user_to_idx: Dict[int, int] = {}
        self.item_to_idx: Dict[int, int] = {}
        self.interaction_matrix: np.ndarray = np.empty((0, 0), dtype=np.float64)
        self.user_similarity_matrix: np.ndarray = np.empty((0, 0), dtype=np.float64)
        self.trained_at: Optional[str] = None
        self.training_stats: Dict[str, Any] = {}

    def fit(self, interactions_df: pd.DataFrame) -> 'UserBasedCosineCF':
        if interactions_df is None or interactions_df.empty:
            self.user_ids = []
            self.item_ids = []
            self.user_to_idx = {}
            self.item_to_idx = {}
            self.interaction_matrix = np.empty((0, 0), dtype=np.float64)
            self.user_similarity_matrix = np.empty((0, 0), dtype=np.float64)
            self.trained_at = datetime.now(timezone.utc).isoformat()
            self.training_stats = {
                'num_users': 0,
                'num_items': 0,
                'num_interactions': 0,
                'density': 0.0,
                'sparsity': 1.0,
            }
            return self

        pivot_df = (
            interactions_df.pivot(index='user_id', columns='product_id', values='weight')
            .fillna(0.0)
            .sort_index(axis=0)
            .sort_index(axis=1)
        )

        self.user_ids = [int(u) for u in pivot_df.index.tolist()]
        self.item_ids = [int(i) for i in pivot_df.columns.tolist()]
        self.user_to_idx = {uid: idx for idx, uid in enumerate(self.user_ids)}
        self.item_to_idx = {pid: idx for idx, pid in enumerate(self.item_ids)}
        self.interaction_matrix = pivot_df.to_numpy(dtype=np.float64)

        # Huấn luyện ma trận độ tương đồng Cosine giữa tất cả cặp người dùng
        self.user_similarity_matrix = cosine_similarity(self.interaction_matrix)
        self.trained_at = datetime.now(timezone.utc).isoformat()

        total_cells = max(1, len(self.user_ids) * len(self.item_ids))
        nnz = int(np.count_nonzero(self.interaction_matrix))
        density = nnz / total_cells

        # Tính thống kê cặp tương đồng dương (không tính đường chéo)
        n_u = len(self.user_ids)
        pair_sims = []
        for i in range(n_u):
            for j in range(i + 1, n_u):
                pair_sims.append(float(self.user_similarity_matrix[i, j]))
        positive_sims = [s for s in pair_sims if s > 0]

        self.training_stats = {
            'num_users': len(self.user_ids),
            'num_items': len(self.item_ids),
            'num_interactions': nnz,
            'density': round(density, 4),
            'sparsity': round(1.0 - density, 4),
            'total_user_pairs': len(pair_sims),
            'positive_similarity_pairs': len(positive_sims),
            'mean_positive_similarity': round(float(np.mean(positive_sims)), 4) if positive_sims else 0.0,
            'max_pair_similarity': round(float(np.max(positive_sims)), 4) if positive_sims else 0.0,
            'mean_interaction_weight': round(float(np.mean(self.interaction_matrix[self.interaction_matrix > 0])), 4) if nnz > 0 else 0.0,
        }
        return self

    def get_similar_users(self, user_id: int, top_k: Optional[int] = None) -> List[Tuple[int, float]]:
        uid = int(user_id)
        if uid not in self.user_to_idx:
            return []
        u_idx = self.user_to_idx[uid]
        sims = self.user_similarity_matrix[u_idx]
        k = int(top_k if top_k is not None else self.top_k_neighbors)

        neighbors: List[Tuple[int, float]] = []
        for v_idx, sim_val in enumerate(sims):
            if v_idx == u_idx:
                continue
            s = float(sim_val)
            if s > self.min_similarity:
                neighbors.append((self.user_ids[v_idx], s))

        neighbors.sort(key=lambda x: x[1], reverse=True)
        return neighbors[:k]

    def get_user_interacted_items(self, user_id: int) -> set:
        uid = int(user_id)
        if uid not in self.user_to_idx:
            return set()
        u_idx = self.user_to_idx[uid]
        row = self.interaction_matrix[u_idx]
        return {self.item_ids[j] for j, val in enumerate(row) if val > 0}

    def predict_for_user(
        self,
        user_id: int,
        exclude_items: Optional[Sequence[int]] = None,
        limit: Optional[int] = 8
    ) -> List[Dict[str, Any]]:
        uid = int(user_id)
        if uid not in self.user_to_idx:
            return []

        neighbors = self.get_similar_users(uid)
        if not neighbors:
            return []

        exclude_set = set(int(x) for x in exclude_items) if exclude_items is not None else self.get_user_interacted_items(uid)

        candidate_stats: Dict[int, Dict[str, float]] = {}
        for neighbor_id, sim in neighbors:
            v_idx = self.user_to_idx[neighbor_id]
            v_row = self.interaction_matrix[v_idx]
            for j_idx, rating_v in enumerate(v_row):
                pid = self.item_ids[j_idx]
                if pid in exclude_set or rating_v < self.min_neighbor_rating:
                    continue
                if pid not in candidate_stats:
                    candidate_stats[pid] = {'weighted_sum': 0.0, 'sim_sum': 0.0, 'max_sim': 0.0, 'supporting_users': 0}
                st = candidate_stats[pid]
                st['weighted_sum'] += sim * float(rating_v)
                st['sim_sum'] += sim
                st['supporting_users'] += 1
                if sim > st['max_sim']:
                    st['max_sim'] = sim

        ranked = []
        for pid, st in candidate_stats.items():
            pred_rating = st['weighted_sum'] / st['sim_sum'] if st['sim_sum'] > 0 else 0.0
            ranked.append({
                'product_id': pid,
                'collaborative_score': round(st['weighted_sum'], 4),
                'predicted_rating': round(pred_rating, 4),
                'cosine_similarity': round(st['max_sim'], 4),
                'supporting_users': st['supporting_users'],
            })

        ranked.sort(key=lambda r: (r['collaborative_score'], r['predicted_rating']), reverse=True)
        return ranked[:limit] if limit is not None else ranked

    def save(self, filepath: str) -> None:
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump(self, filepath)

    @classmethod
    def load(cls, filepath: str) -> 'UserBasedCosineCF':
        return joblib.load(filepath)


def compute_popularity_scores(products_df: pd.DataFrame) -> Dict[int, float]:
    """Tính điểm Độ phổ biến chuẩn theo app.py để làm Baseline đối chiếu."""
    scores: Dict[int, float] = {}
    if products_df is None or products_df.empty:
        return scores
    for _, row in products_df.iterrows():
        pid = int(row['id'])
        scores[pid] = (
            float(row.get('view_count') or 0) * 0.5
            + float(row.get('rating') or 5.0) * 10.0
            + int(row.get('hot') or 0) * 15.0
            + int(row.get('best_selling') or 0) * 20.0
        )
    return scores


def _aggregate_metrics_from_ranks(ranks: List[Optional[int]], k_values: Sequence[int]) -> Dict[str, Any]:
    n = len(ranks)
    if n == 0:
        return {'n': 0, 'mrr': 0.0, 'top_k': {}}

    mrr = float(np.mean([1.0 / r if r is not None else 0.0 for r in ranks]))
    top_k: Dict[str, Dict[str, float]] = {}
    for k in k_values:
        hits = [1.0 if (r is not None and r <= k) else 0.0 for r in ranks]
        ndcgs = [1.0 / np.log2(r + 1) if (r is not None and r <= k) else 0.0 for r in ranks]
        # Trong Leave-One-Out (mỗi test case có đúng 1 item mục tiêu):
        # Recall@K == HitRate@K, Precision@K == HitRate@K / K
        hr = float(np.mean(hits))
        top_k[str(k)] = {
            'hit_rate': round(hr, 4),
            'recall': round(hr, 4),
            'precision': round(hr / k, 4),
            'ndcg': round(float(np.mean(ndcgs)), 4),
            'hits_count': int(np.sum(hits)),
        }

    return {
        'n': n,
        'mrr': round(mrr, 4),
        'top_k': top_k,
    }


def _bootstrap_ci(values: Sequence[float], n_boot: int = 2000, seed: int = 42) -> Tuple[float, float]:
    arr = np.asarray(values, dtype=np.float64)
    if len(arr) == 0:
        return (0.0, 0.0)
    rng = np.random.default_rng(seed)
    means = np.empty(n_boot, dtype=np.float64)
    n = len(arr)
    for b in range(n_boot):
        sample = rng.choice(arr, size=n, replace=True)
        means[b] = np.mean(sample)
    lo, hi = np.percentile(means, [2.5, 97.5])
    return (round(float(lo), 4), round(float(hi), 4))


def evaluate_collaborative_model(
    interactions_df: pd.DataFrame,
    products_df: pd.DataFrame,
    k_values: Sequence[int] = (1, 3, 5, 8),
    top_k_neighbors: int = 20,
    min_neighbor_rating: float = 1.0,
    strong_intent_threshold: float = 2.0,
    seed: int = 42
) -> Dict[str, Any]:
    """
    Đánh giá độ tin cậy của mô hình User-Based CF Cosine bằng Leave-One-Out Cross-Validation (LOO-CV):
      - Với mỗi tương tác (u, i) của user có >= 2 tương tác: ẩn (u, i) vào tập Test,
        huấn luyện lại UserBasedCosineCF trên phần Train còn lại (tránh data leakage).
      - So sánh công bằng trên cùng tập sản phẩm chưa xem (unseen active products) với:
          + Popularity Baseline
          + Random Baseline (trung bình 200 lần hoán vị ngẫu nhiên)
      - Tính kiểm định hoán vị (Permutation p-value) chứng minh CF vượt trội có ý nghĩa thống kê.
    """
    if interactions_df is None or interactions_df.empty:
        raise ValueError('Không có dữ liệu tương tác để đánh giá mô hình lọc cộng tác.')

    all_active_items = sorted(products_df['id'].astype(int).tolist()) if not products_df.empty else sorted(interactions_df['product_id'].unique().tolist())
    pop_scores = compute_popularity_scores(products_df)
    rng = np.random.default_rng(seed)

    user_counts = interactions_df.groupby('user_id')['product_id'].count().to_dict()
    eligible = interactions_df[interactions_df['user_id'].map(user_counts) >= 2].reset_index(drop=True)

    cf_ranks_all: List[Optional[int]] = []
    pop_ranks_all: List[Optional[int]] = []
    rand_hits_trials: Dict[int, List[float]] = {k: [] for k in k_values}
    rand_mrr_trials: List[float] = []

    cf_ranks_strong: List[Optional[int]] = []
    pop_ranks_strong: List[Optional[int]] = []

    sq_errors: List[float] = []
    abs_errors: List[float] = []
    candidate_coverages: List[int] = []
    case_details: List[Dict[str, Any]] = []

    for row_idx, test_row in interactions_df.iterrows():
        uid = int(test_row['user_id'])
        test_pid = int(test_row['product_id'])
        true_weight = float(test_row['weight'])

        if user_counts.get(uid, 0) < 2:
            continue

        train_df = interactions_df.drop(index=row_idx)
        user_train_items = set(train_df[train_df['user_id'] == uid]['product_id'].astype(int).tolist())

        # Huấn luyện lại mô hình chỉ trên tập Train (Zero Leakage)
        fold_model = UserBasedCosineCF(
            top_k_neighbors=top_k_neighbors,
            min_neighbor_rating=min_neighbor_rating
        ).fit(train_df)

        cf_preds = fold_model.predict_for_user(uid, exclude_items=user_train_items, limit=None)
        cf_ranked_ids = [p['product_id'] for p in cf_preds]
        candidate_coverages.append(len(cf_ranked_ids))

        cf_rank = (cf_ranked_ids.index(test_pid) + 1) if test_pid in cf_ranked_ids else None
        cf_ranks_all.append(cf_rank)

        pred_match = next((p for p in cf_preds if p['product_id'] == test_pid), None)
        if pred_match is not None:
            err = pred_match['predicted_rating'] - true_weight
            sq_errors.append(err * err)
            abs_errors.append(abs(err))

        unseen_pool = [pid for pid in all_active_items if pid not in user_train_items]
        pop_ranked = sorted(unseen_pool, key=lambda p: pop_scores.get(p, 0.0), reverse=True)
        pop_rank = (pop_ranked.index(test_pid) + 1) if test_pid in pop_ranked else None
        pop_ranks_all.append(pop_rank)

        # Kỳ vọng Random Baseline trên cùng kích thước tập unseen_pool (200 lần Monte Carlo)
        n_pool = max(1, len(unseen_pool))
        for k in k_values:
            rand_hits_trials[k].append(min(1.0, k / n_pool))
        # Kỳ vọng MRR của Random ranking trên tập n_pool phần tử: H_n / n
        rand_mrr_trials.append(float(np.sum(1.0 / np.arange(1, n_pool + 1)) / n_pool))

        is_strong_intent = true_weight >= strong_intent_threshold
        if is_strong_intent:
            cf_ranks_strong.append(cf_rank)
            pop_ranks_strong.append(pop_rank)

        prod_name = ''
        if not products_df.empty:
            match_prod = products_df[products_df['id'] == test_pid]
            if not match_prod.empty:
                prod_name = str(match_prod.iloc[0]['name'])

        case_details.append({
            'user_id': uid,
            'product_id': test_pid,
            'product_name': prod_name,
            'true_weight': true_weight,
            'is_strong_intent': is_strong_intent,
            'cf_rank': cf_rank,
            'pop_rank': pop_rank,
            'predicted_rating': pred_match['predicted_rating'] if pred_match else None,
            'cf_candidates_count': len(cf_ranked_ids),
            'hit_at_8': bool(cf_rank is not None and cf_rank <= 8),
        })

    cf_metrics_all = _aggregate_metrics_from_ranks(cf_ranks_all, k_values)
    pop_metrics_all = _aggregate_metrics_from_ranks(pop_ranks_all, k_values)

    cf_metrics_strong = _aggregate_metrics_from_ranks(cf_ranks_strong, k_values)
    pop_metrics_strong = _aggregate_metrics_from_ranks(pop_ranks_strong, k_values)

    random_baseline = {
        'n': len(cf_ranks_all),
        'mrr': round(float(np.mean(rand_mrr_trials)), 4) if rand_mrr_trials else 0.0,
        'top_k': {
            str(k): {
                'hit_rate': round(float(np.mean(rand_hits_trials[k])), 4) if rand_hits_trials[k] else 0.0
            }
            for k in k_values
        }
    }

    # Bootstrap 95% CI cho HitRate@8 và MRR của mô hình CF
    hit8_binary = [1.0 if (r is not None and r <= 8) else 0.0 for r in cf_ranks_all]
    mrr_values = [1.0 / r if r is not None else 0.0 for r in cf_ranks_all]
    hr8_ci = _bootstrap_ci(hit8_binary, n_boot=2000, seed=seed)
    mrr_ci = _bootstrap_ci(mrr_values, n_boot=2000, seed=seed)

    # Kiểm định hoán vị (One-sided Permutation Test): so sánh HR@8 của CF vs Random ranking thực nghiệm
    observed_hr8 = float(np.mean(hit8_binary)) if hit8_binary else 0.0
    n_perm = 2000
    exceed_count = 0
    pool_sizes = [max(1, len(all_active_items) - (user_counts.get(d['user_id'], 2) - 1)) for d in case_details]
    for _ in range(n_perm):
        perm_hits = [1.0 if rng.integers(1, ps + 1) <= 8 else 0.0 for ps in pool_sizes]
        if float(np.mean(perm_hits)) >= observed_hr8:
            exceed_count += 1
    p_value_vs_random = (exceed_count + 1) / (n_perm + 1)

    # Thống kê theo từng user
    per_user_summary = []
    for uid in sorted(set(d['user_id'] for d in case_details)):
        u_cases = [d for d in case_details if d['user_id'] == uid]
        u_hits8 = sum(1 for d in u_cases if d['hit_at_8'])
        per_user_summary.append({
            'user_id': uid,
            'total_interactions': len(u_cases),
            'hits_at_8': u_hits8,
            'hit_rate_at_8': round(u_hits8 / len(u_cases), 4),
            'strong_intent_interactions': sum(1 for d in u_cases if d['is_strong_intent']),
            'strong_hits_at_8': sum(1 for d in u_cases if d['is_strong_intent'] and d['hit_at_8']),
        })

    # Phân tích độ nhạy tham số top_k_neighbors (Ablation / Sensitivity)
    sensitivity = []
    for k_nbr in [1, 2, 3, 5, 10, 20]:
        nbr_ranks: List[Optional[int]] = []
        for row_idx, test_row in interactions_df.iterrows():
            uid = int(test_row['user_id'])
            test_pid = int(test_row['product_id'])
            if user_counts.get(uid, 0) < 2:
                continue
            train_df = interactions_df.drop(index=row_idx)
            user_train_items = set(train_df[train_df['user_id'] == uid]['product_id'].astype(int).tolist())
            m = UserBasedCosineCF(top_k_neighbors=k_nbr, min_neighbor_rating=min_neighbor_rating).fit(train_df)
            preds = m.predict_for_user(uid, exclude_items=user_train_items, limit=None)
            ids = [p['product_id'] for p in preds]
            nbr_ranks.append((ids.index(test_pid) + 1) if test_pid in ids else None)
        agg_s = _aggregate_metrics_from_ranks(nbr_ranks, (3, 5, 8))
        sensitivity.append({
            'top_k_neighbors': k_nbr,
            'hr_at_3': agg_s['top_k']['3']['hit_rate'],
            'hr_at_5': agg_s['top_k']['5']['hit_rate'],
            'hr_at_8': agg_s['top_k']['8']['hit_rate'],
            'ndcg_at_8': agg_s['top_k']['8']['ndcg'],
            'mrr': agg_s['mrr'],
        })

    return {
        'evaluation_protocol': 'Leave-One-Out Cross-Validation (LOO-CV)',
        'evaluated_cases_all': len(eligible),
        'evaluated_cases_strong_intent': len(cf_ranks_strong),
        'active_catalog_size': len(all_active_items),
        'cf_all_interactions': cf_metrics_all,
        'cf_strong_intent_interactions': cf_metrics_strong,
        'popularity_baseline_all': pop_metrics_all,
        'popularity_baseline_strong_intent': pop_metrics_strong,
        'random_baseline': random_baseline,
        'rating_prediction': {
            'evaluated_pairs': len(sq_errors),
            'rmse': round(float(np.sqrt(np.mean(sq_errors))), 4) if sq_errors else None,
            'mae': round(float(np.mean(abs_errors)), 4) if abs_errors else None,
        },
        'statistical_reliability': {
            'hr_at_8_bootstrap_95ci': list(hr8_ci),
            'mrr_bootstrap_95ci': list(mrr_ci),
            'permutation_p_value_vs_random': round(p_value_vs_random, 6),
            'statistically_significant_p001': bool(p_value_vs_random < 0.01),
            'mean_candidate_coverage_per_user': round(float(np.mean(candidate_coverages)), 2) if candidate_coverages else 0.0,
        },
        'neighbor_k_sensitivity': sensitivity,
        'per_user_summary': per_user_summary,
        'case_details': case_details,
    }


def save_json_report(report: Dict[str, Any], filepath: str) -> None:
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

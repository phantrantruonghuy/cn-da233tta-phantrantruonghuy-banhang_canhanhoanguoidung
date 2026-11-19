from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import os
import pandas as pd
import numpy as np
import pymysql
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from collaborative_model import UserBasedCosineCF

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TRAINED_MODEL_PATH = os.path.join(BASE_DIR, 'models', 'cf_cosine_model.pkl')
EVAL_REPORT_PATH = os.path.join(BASE_DIR, 'models', 'evaluation_report.json')

# 1. Cấu hình kết nối tới Database MySQL của dự án trên XAMPP
DB_CONFIG = {
    'host': 'localhost',
    'port': 3306,
    'user': 'root',
    'password': '',
    'database': 'phone_store_db',
    'charset': 'utf8mb4'
}


def get_connection():
    return pymysql.connect(**DB_CONFIG)

# 2. Dùng Pandas đọc & chuẩn hóa dữ liệu đặc trưng sản phẩm (Giải pháp Cold-start & thuộc tính rời rạc)
def get_products_dataframe():
    conn = get_connection()
    sql = """
        SELECT id, name, brand, category, price, old_price, discount,
               ram, storage, rating, hot, best_selling, view_count,
               image, specs, description
        FROM products
        WHERE is_active = 1
    """
    df = pd.read_sql(sql, conn)
    conn.close()

    # Dùng Pandas xử lý dữ liệu khuyết và ghép nối các thuộc tính rời rạc thành văn bản đặc trưng
    df['brand_clean'] = df['brand'].fillna('').astype(str).str.lower()
    df['ram_tag'] = 'ram_' + df['ram'].fillna(8).astype(int).astype(str) + 'gb'
    df['rom_tag'] = 'rom_' + df['storage'].fillna(128).astype(int).astype(str) + 'gb'
    df['specs_clean'] = df['specs'].fillna('').astype(str).str.lower()
    df['desc_clean'] = df['description'].fillna('').astype(str).str.lower()

    def get_price_group(price):
        p = float(price or 0)
        if p < 7000000: return 'phan_khuc_gia_re'
        if p <= 15000000: return 'phan_khuc_tam_trung'
        if p <= 25000000: return 'phan_khuc_can_cao_cap'
        return 'phan_khuc_flagship_cao_cap'

    df['price_group'] = df['price'].apply(get_price_group)

    # Cột combined_features dùng để đưa vào thuật toán TF-IDF
    df['combined_features'] = (
        df['brand_clean'] + ' ' + df['brand_clean'] + ' ' +
        df['price_group'] + ' ' +
        df['ram_tag'] + ' ' +
        df['rom_tag'] + ' ' +
        df['specs_clean'] + ' ' +
        df['desc_clean']
    )
    return df

# 3. Dùng Pandas tổng hợp lịch sử MUA HÀNG cho Lọc cộng tác (1 tiêu chí duy nhất: Orders != cancelled)
def get_interactions_dataframe():
    conn = get_connection()
    records = []

    df_ord = pd.read_sql("""
        SELECT o.user_id, oi.product_id, oi.quantity
        FROM orders o
        INNER JOIN order_items oi ON o.id = oi.order_id
        WHERE o.user_id IS NOT NULL AND oi.product_id IS NOT NULL AND o.order_status != 'cancelled'
    """, conn)
    for _, r in df_ord.iterrows():
        qty = min(3, max(1, int(r['quantity'] or 1)))
        records.append({'user_id': int(r['user_id']), 'product_id': int(r['product_id']), 'score': 5.0 * qty})

    conn.close()
    if not records:
        return pd.DataFrame(columns=['user_id', 'product_id', 'score'])

    df_all = pd.DataFrame(records)
    return df_all.groupby(['user_id', 'product_id'], as_index=False)['score'].sum()

# =========================================================================
# THUẬT TOÁN 1: POPULARITY-BASED RECOMMENDATION (Gợi ý theo Độ phổ biến)
# =========================================================================
def recommend_popularity(df_products, limit=8):
    df = df_products.copy()
    df['popularity_score'] = (
        df['view_count'].fillna(0) * 0.5 +
        df['rating'].fillna(5) * 10.0 +
        df['hot'].fillna(0).astype(int) * 15.0 +
        df['best_selling'].fillna(0).astype(int) * 20.0
    ).round(2)
    top = df.sort_values(by='popularity_score', ascending=False).head(limit)
    return top[['id', 'name', 'brand', 'price', 'ram', 'storage', 'rating', 'image', 'popularity_score']].to_dict(orient='records')

# =========================================================================
# THUẬT TOÁN 2: CONTENT-BASED FILTERING (TF-IDF + Cosine Similarity)
# =========================================================================
def recommend_content_based(user_id, df_products, df_inter, limit=8):
    # Vector hóa đặc trưng sản phẩm bằng TF-IDF của Scikit-learn
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(df_products['combined_features'])

    # Tính ma trận độ tương đồng Cosine giữa tất cả các sản phẩm
    cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)

    user_rows = df_inter[df_inter['user_id'] == user_id]
    if user_rows.empty:
        # Nếu khách hàng mới chưa có tương tác (Cold-start) -> dùng Popularity-Based
        return recommend_popularity(df_products, limit)

    id_to_index = {int(pid): idx for idx, pid in enumerate(df_products['id'])}
    sim_scores = np.zeros(len(df_products))

    for _, row in user_rows.iterrows():
        pid = int(row['product_id'])
        weight = float(row['score'])
        if pid in id_to_index:
            idx = id_to_index[pid]
            sim_scores += cosine_sim[idx] * weight

    df_res = df_products.copy()
    df_res['tfidf_cosine_score'] = np.round(sim_scores, 4)
    top = df_res.sort_values(by='tfidf_cosine_score', ascending=False).head(limit)
    return top[['id', 'name', 'brand', 'price', 'ram', 'storage', 'rating', 'image', 'tfidf_cosine_score']].to_dict(orient='records')

# =========================================================================
# THUẬT TOÁN 3: USER-BASED COLLABORATIVE FILTERING (Cosine Similarity)
# =========================================================================
def load_trained_cf_model():
    if os.path.exists(TRAINED_MODEL_PATH):
        try:
            return UserBasedCosineCF.load(TRAINED_MODEL_PATH)
        except Exception:
            return None
    return None


def recommend_collaborative(user_id, df_products, df_inter, limit=8):
    trained_model = load_trained_cf_model()
    if trained_model is not None and user_id in trained_model.user_to_idx:
        preds = trained_model.predict_for_user(user_id, limit=limit)
        if preds:
            pred_map = {p['product_id']: p for p in preds}
            top_ids = [p['product_id'] for p in preds]
            df_top = df_products[df_products['id'].isin(top_ids)].copy()
            df_top['collaborative_cosine_score'] = df_top['id'].map(lambda pid: pred_map[int(pid)]['collaborative_score'])
            df_top['predicted_rating'] = df_top['id'].map(lambda pid: pred_map[int(pid)]['predicted_rating'])
            df_top['cosine_similarity'] = df_top['id'].map(lambda pid: pred_map[int(pid)]['cosine_similarity'])
            df_top = df_top.sort_values(by=['collaborative_cosine_score', 'predicted_rating'], ascending=False)
            return df_top[['id', 'name', 'brand', 'price', 'ram', 'storage', 'rating', 'image', 'collaborative_cosine_score', 'predicted_rating', 'cosine_similarity']].to_dict(orient='records')

    if df_inter.empty or user_id not in df_inter['user_id'].values:
        return recommend_popularity(df_products, limit)

    inter_renamed = df_inter.rename(columns={'score': 'weight'})
    cf_model = UserBasedCosineCF(top_k_neighbors=20, min_neighbor_rating=1.0).fit(inter_renamed)
    preds = cf_model.predict_for_user(user_id, limit=limit)
    if not preds:
        return recommend_content_based(user_id, df_products, df_inter, limit)

    pred_map = {p['product_id']: p for p in preds}
    top_ids = [p['product_id'] for p in preds]
    df_top = df_products[df_products['id'].isin(top_ids)].copy()
    df_top['collaborative_cosine_score'] = df_top['id'].map(lambda pid: pred_map[int(pid)]['collaborative_score'])
    df_top['predicted_rating'] = df_top['id'].map(lambda pid: pred_map[int(pid)]['predicted_rating'])
    df_top['cosine_similarity'] = df_top['id'].map(lambda pid: pred_map[int(pid)]['cosine_similarity'])
    df_top = df_top.sort_values(by=['collaborative_cosine_score', 'predicted_rating'], ascending=False)
    return df_top[['id', 'name', 'brand', 'price', 'ram', 'storage', 'rating', 'image', 'collaborative_cosine_score', 'predicted_rating', 'cosine_similarity']].to_dict(orient='records')

# =========================================================================
# API ENDPOINT CHO FRONTEND / BACKEND GỌI TỚI
# =========================================================================
@app.route('/api/recommend', methods=['GET'])
def get_recommendations():
    user_id = request.args.get('userId', default=6, type=int)
    algo = request.args.get('type', default='hybrid', type=str).lower()
    limit = request.args.get('limit', default=8, type=int)

    df_products = get_products_dataframe()
    df_inter = get_interactions_dataframe()

    if algo == 'popularity':
        results = recommend_popularity(df_products, limit)
    elif algo == 'content':
        results = recommend_content_based(user_id, df_products, df_inter, limit)
    elif algo == 'collaborative':
        results = recommend_collaborative(user_id, df_products, df_inter, limit)
    else:
        # Weighted Hybrid kết hợp đồng thời cả 3 thuật toán: 35% CF + 45% CB + 20% Popularity
        pool_size = max(len(df_products), limit)
        cf_list = recommend_collaborative(user_id, df_products, df_inter, pool_size)
        cb_list = recommend_content_based(user_id, df_products, df_inter, pool_size)
        pop_list = recommend_popularity(df_products, pool_size)

        cf_map = {int(it['id']): it for it in cf_list if 'collaborative_cosine_score' in it}
        cb_map = {int(it['id']): it for it in cb_list if 'tfidf_cosine_score' in it}
        pop_map = {int(it['id']): it for it in pop_list}

        max_cf = max((float(v.get('collaborative_cosine_score') or 0) for v in cf_map.values()), default=0.0)
        max_cb = max((float(v.get('tfidf_cosine_score') or 0) for v in cb_map.values()), default=0.0)
        max_pop = max((float(v.get('popularity_score') or 0) for v in pop_map.values()), default=0.0)

        w_cf, w_cb, w_pop = (0.35, 0.45, 0.20) if cf_map else ((0.0, 0.70, 0.30) if cb_map else (0.0, 0.0, 1.0))

        all_items = {}
        for lst in (cf_list, cb_list, pop_list):
            for it in lst:
                all_items[int(it['id'])] = it

        fused = []
        for pid, base_item in all_items.items():
            s_cf = (float(cf_map[pid]['collaborative_cosine_score']) / max_cf) if (pid in cf_map and max_cf > 0) else 0.0
            s_cb = (float(cb_map[pid]['tfidf_cosine_score']) / max_cb) if (pid in cb_map and max_cb > 0) else 0.0
            s_pop = (float(pop_map[pid]['popularity_score']) / max_pop) if (pid in pop_map and max_pop > 0) else 0.0

            hybrid_score = w_cf * s_cf + w_cb * s_cb + w_pop * s_pop
            sources = []
            if s_cf > 0 and w_cf > 0: sources.append('collaborative')
            if s_cb > 0 and w_cb > 0: sources.append('content')
            if s_pop > 0 and w_pop > 0: sources.append('popularity')

            fused.append({
                **base_item,
                'recommendation_source': 'hybrid',
                'contributing_sources': sources,
                'hybrid_score': round(hybrid_score, 4),
                'hybrid_weights': {'collaborative': w_cf, 'content': w_cb, 'popularity': w_pop}
            })

        fused.sort(key=lambda x: x['hybrid_score'], reverse=True)
        results = fused[:limit]

    return jsonify({
        'status': 'success',
        'algorithm': algo,
        'user_id': user_id,
        'total_interactions_recorded': len(df_inter),
        'recommendations': results
    })


@app.route('/api/model/metrics', methods=['GET'])
def get_model_metrics():
    if not os.path.exists(EVAL_REPORT_PATH):
        return jsonify({
            'status': 'error',
            'message': 'Chưa có báo cáo huấn luyện. Hãy chạy python train_collaborative.py'
        }), 404
    with open(EVAL_REPORT_PATH, 'r', encoding='utf-8') as f:
        report = json.load(f)
    return jsonify({
        'status': 'success',
        'model_loaded': os.path.exists(TRAINED_MODEL_PATH),
        'report': report
    })


@app.route('/api/model/similarity', methods=['GET'])
def get_model_similarity():
    model = load_trained_cf_model()
    if model is None:
        return jsonify({
            'status': 'error',
            'message': 'Chưa có mô hình đã huấn luyện. Hãy chạy python train_collaborative.py'
        }), 404
    return jsonify({
        'status': 'success',
        'trained_at': model.trained_at,
        'training_stats': model.training_stats,
        'user_ids': model.user_ids,
        'similarity_matrix': model.user_similarity_matrix.round(4).tolist()
    })

if __name__ == '__main__':
    print("✅ Dịch vụ Gợi ý Sản phẩm (Python Flask + Pandas + Scikit-learn) đang chạy tại http://localhost:5001")
    app.run(host='0.0.0.0', port=5001, debug=True)
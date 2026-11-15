from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import pymysql
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = Flask(__name__)
CORS(app)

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

# 3. Dùng Pandas tổng hợp lịch sử tương tác (Xem, Yêu thích, Đánh giá, Mua hàng)
def get_interactions_dataframe():
    conn = get_connection()
    records = []

    # Nguồn 1: Lịch sử click xem sản phẩm (Trọng số: 1.0 - 2.0 điểm)
    df_views = pd.read_sql("SELECT user_id, product_id, view_count FROM user_browsing_history", conn)
    for _, r in df_views.iterrows():
        w = 2.0 if int(r['view_count'] or 1) >= 3 else 1.0
        records.append({'user_id': int(r['user_id']), 'product_id': int(r['product_id']), 'score': w})

    # Nguồn 2: Thả tim / Yêu thích (Trọng số: 3.0 điểm)
    df_wish = pd.read_sql("SELECT user_id, product_id FROM user_wishlists", conn)
    for _, r in df_wish.iterrows():
        records.append({'user_id': int(r['user_id']), 'product_id': int(r['product_id']), 'score': 3.0})

    # Nguồn 3: Đánh giá sao (Trọng số: 1.0 - 5.0 điểm)
    df_rev = pd.read_sql("SELECT user_id, product_id, rating FROM reviews WHERE user_id IS NOT NULL AND product_id IS NOT NULL", conn)
    for _, r in df_rev.iterrows():
        records.append({'user_id': int(r['user_id']), 'product_id': int(r['product_id']), 'score': float(r['rating'] or 5)})

    # Nguồn 4: Đặt mua hàng (Trọng số: 5.0 điểm)
        df_ord = pd.read_sql("""
        SELECT o.user_id, oi.product_id, oi.quantity
        FROM orders o
        INNER JOIN order_items oi ON o.id = oi.order_id
        WHERE o.user_id IS NOT NULL AND oi.product_id IS NOT NULL AND o.order_status != 'cancelled'
    """, conn)
    for _, r in df_ord.iterrows():
        records.append({'user_id': int(r['user_id']), 'product_id': int(r['product_id']), 'score': 5.0})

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
def recommend_collaborative(user_id, df_products, df_inter, limit=8):
    if df_inter.empty or user_id not in df_inter['user_id'].values:
        return recommend_popularity(df_products, limit)

    # Xây dựng ma trận User - Item
    matrix = df_inter.pivot(index='user_id', columns='product_id', values='score').fillna(0)

    # Tính độ tương đồng Cosine giữa các User
    user_cosine = cosine_similarity(matrix)
    user_sim_df = pd.DataFrame(user_cosine, index=matrix.index, columns=matrix.index)

    # Lấy độ tương đồng của user_id với những người dùng khác
    similar_users = user_sim_df[user_id].drop(index=user_id, errors='ignore')
    similar_users = similar_users[similar_users > 0]

    if similar_users.empty:
        return recommend_content_based(user_id, df_products, df_inter, limit)

    # Dự đoán điểm quan tâm sản phẩm từ các người dùng tương đồng
    other_ratings = matrix.loc[similar_users.index]
    predicted_scores = similar_users.values.dot(other_ratings.values) / (similar_users.sum() + 1e-9)
    pred_series = pd.Series(predicted_scores, index=matrix.columns)

    # Loại trừ sản phẩm user đã tương tác
    seen_pids = set(df_inter[df_inter['user_id'] == user_id]['product_id'])
    pred_series = pred_series.drop(labels=list(seen_pids), errors='ignore')
    pred_series = pred_series[pred_series > 0].sort_values(ascending=False)

    if pred_series.empty:
        return recommend_content_based(user_id, df_products, df_inter, limit)

    top_ids = pred_series.head(limit).index.tolist()
    df_top = df_products[df_products['id'].isin(top_ids)].copy()
    df_top['collaborative_cosine_score'] = df_top['id'].map(pred_series).round(4)
    df_top = df_top.sort_values(by='collaborative_cosine_score', ascending=False)
    return df_top[['id', 'name', 'brand', 'price', 'ram', 'storage', 'rating', 'image', 'collaborative_cosine_score']].to_dict(orient='records')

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
        # Hybrid kết hợp cả 3 thuật toán
        cf = recommend_collaborative(user_id, df_products, df_inter, limit)
        cb = recommend_content_based(user_id, df_products, df_inter, limit)
        pop = recommend_popularity(df_products, limit)
        seen = set()
        results = []
        for item in (cf + cb + pop):
            if item['id'] not in seen:
                seen.add(item['id'])
                results.append(item)
            if len(results) >= limit:
                break

    return jsonify({
        'status': 'success',
        'algorithm': algo,
        'user_id': user_id,
        'total_interactions_recorded': len(df_inter),
        'recommendations': results
    })

if __name__ == '__main__':
    print("✅ Dịch vụ Gợi ý Sản phẩm (Python Flask + Pandas + Scikit-learn) đang chạy tại http://localhost:5001")
    app.run(host='0.0.0.0', port=5001, debug=True)
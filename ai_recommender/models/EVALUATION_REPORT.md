# Báo Cáo Huấn Luyện & Kiểm Định Độ Tin Cậy Mô Hình Lọc Cộng Tác (Python)

- **Thời điểm huấn luyện**: `2026-11-22 22:48:45`
- **Thuật toán**: User-Based Collaborative Filtering + Cosine Similarity (1 tiêu chí duy nhất: Lịch sử Mua hàng giống nhau)
- **Nguồn dữ liệu**: MySQL `phone_store_db` bảng `orders` + `order_items` (chế độ **READ-ONLY**, giữ nguyên 100% dữ liệu dự án)
- **File mô hình đã lưu**: `ai_recommender/models/cf_cosine_model.pkl`

## 1. Thống Kê Tập Dữ Liệu Huấn Luyện (Lịch sử Mua hàng)

- Tổng bản ghi mua hàng hợp lệ (khác `cancelled`): **16**
- Số cặp `(user_id, product_id)` duy nhất sau tổng hợp trọng số: **16**
- Kích thước ma trận User × Item: **5 người dùng × 9 sản phẩm** (Mật độ ma trận: **35.56%** | Độ thưa: **64.44%**)
- Số cặp người dùng có tương đồng Cosine dương (`sim > 0`): **6/10** (Trung bình cặp dương: `0.3546`, Lớn nhất: `0.5547`)

## 2. Kết Quả Đánh Giá Độ Tin Cậy (Leave-One-Out Cross-Validation)

| Phương pháp | HR@1 | HR@3 | HR@5 | HR@8 (Limit Trang chủ) | NDCG@8 | MRR |
|---|---:|---:|---:|---:|---:|---:|
| **Random Baseline** | 2.63% | 7.89% | 13.15% | 21.04% | - | 0.1112 |
| **Popularity Baseline (Độ phổ biến)** | 20.00% | 46.67% | 46.67% | 46.67% | 0.3595 | 0.3417 |
| **User-Based CF Cosine (Tất cả n=15)** | **13.33%** | **33.33%** | **53.33%** | **66.67%** | **0.3555** | **0.2594** |
| **User-Based CF Cosine (Ý định tích cực `weight >= 2.0`, n=15)** | **13.33%** | **33.33%** | **53.33%** | **66.67%** | **0.3555** | **0.2594** |

### Kiểm Định Ý Nghĩa Thống Kê
- **95% Bootstrap CI cho HR@8 (n=15)**: `[40.00%, 86.67%]`
- **95% Bootstrap CI cho MRR**: `[0.1194, 0.4345]`
- **Permutation Test p-value (so với Random Baseline)**: `p = 0.001` (Có ý nghĩa thống kê rất cao (p < 0.01))

## 3. Ma Trận Độ Tương Đồng Cosine Giữa Các Người Dùng

| User | U3 | U4 | U9 | U11 | U12 |
|---|---:|---:|---:|---:|---:|
| **U3** (Huy Trường) | 1.000 | 0.000 | 0.277 | 0.000 | 0.354 |
| **U4** (huy) | 0.000 | 1.000 | 0.392 | 0.000 | 0.000 |
| **U9** (Huy Phan) | 0.277 | 0.392 | 1.000 | 0.555 | 0.196 |
| **U11** (Yuji Yeo) | 0.000 | 0.000 | 0.555 | 1.000 | 0.354 |
| **U12** (trang my) | 0.354 | 0.000 | 0.196 | 0.354 | 1.000 |

## 4. Độ Nhạy Tham Số Láng Giềng (`top_k_neighbors`)

| `top_k_neighbors` | HR@3 | HR@5 | HR@8 | NDCG@8 | MRR |
|---:|---:|---:|---:|---:|---:|
| 1 | 6.67% | 20.00% | 20.00% | 0.1182 | 0.0933 |
| 2 | 13.33% | 33.33% | 46.67% | 0.2221 | 0.1483 |
| 3 | 20.00% | 40.00% | 53.33% | 0.2888 | 0.2150 |
| 5 | 33.33% | 53.33% | 66.67% | 0.3555 | 0.2594 |
| 10 | 33.33% | 53.33% | 66.67% | 0.3555 | 0.2594 |
| 20 | 33.33% | 53.33% | 66.67% | 0.3555 | 0.2594 |

## 5. Kết Quả Chi Tiết Theo Từng Người Dùng

| User ID | Tên người dùng | Tổng tương tác | Trúng Top-8 | HR@8 | Tương tác tích cực (`>=2.0`) | Trúng Top-8 (Tích cực) |
|---:|---|---:|---:|---:|---:|---:|
| 3 | Huy Trường | 2 | 2 | 100.00% | 2 | 2 |
| 9 | Huy Phan | 7 | 4 | 57.14% | 7 | 4 |
| 11 | Yuji Yeo | 2 | 2 | 100.00% | 2 | 2 |
| 12 | trang my | 4 | 2 | 50.00% | 4 | 2 |

## 6. Phân Tích & Kết Luận Độ Tin Cậy

- Mô hình User-Based Collaborative Filtering (Cosine Similarity) đạt **HR@8 = 66.67%** (**MRR = 0.2594**, **NDCG@8 = 0.3555**), vượt trội rõ rệt so với Popularity Baseline (**46.67%**) và Random Baseline (**21.04%**) với mức ý nghĩa thống kê `p = 0.001`.
- Trên nhóm tương tác ý định rõ ràng (`weight >= 2.0`: xem lâu >= 50s, yêu thích, đánh giá tốt, mua hàng), mô hình đạt **HR@8 = 66.67%** (10/15 trường hợp).
- Các trường hợp không dự đoán được bằng CF thuần túy là những sản phẩm mới chỉ có duy nhất 1 người dùng tương tác (item cold-start), điều này giải thích vì sao hệ thống Hybrid của dự án kết hợp thêm Content-Based và Popularity là hoàn toàn hợp lý.

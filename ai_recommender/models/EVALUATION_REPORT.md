# Báo Cáo Huấn Luyện & Kiểm Định Độ Tin Cậy Mô Hình Lọc Cộng Tác (Python)

- **Thời điểm huấn luyện**: `2026-11-19 15:53:16`
- **Thuật toán**: User-Based Collaborative Filtering + Cosine Similarity (1 tiêu chí duy nhất: Lịch sử Mua hàng giống nhau)
- **Nguồn dữ liệu**: MySQL `phone_store_db` bảng `orders` + `order_items` (chế độ **READ-ONLY**, giữ nguyên 100% dữ liệu dự án)
- **File mô hình đã lưu**: `ai_recommender/models/cf_cosine_model.pkl`

## 1. Thống Kê Tập Dữ Liệu Huấn Luyện (Lịch sử Mua hàng)

- Tổng bản ghi mua hàng hợp lệ (khác `cancelled`): **12**
- Số cặp `(user_id, product_id)` duy nhất sau tổng hợp trọng số: **12**
- Kích thước ma trận User × Item: **4 người dùng × 7 sản phẩm** (Mật độ ma trận: **42.86%** | Độ thưa: **57.14%**)
- Số cặp người dùng có tương đồng Cosine dương (`sim > 0`): **3/6** (Trung bình cặp dương: `0.4081`, Lớn nhất: `0.5547`)

## 2. Kết Quả Đánh Giá Độ Tin Cậy (Leave-One-Out Cross-Validation)

| Phương pháp | HR@1 | HR@3 | HR@5 | HR@8 (Limit Trang chủ) | NDCG@8 | MRR |
|---|---:|---:|---:|---:|---:|---:|
| **Random Baseline** | 2.65% | 7.96% | 13.27% | 21.24% | - | 0.1120 |
| **Popularity Baseline (Độ phổ biến)** | 27.27% | 45.45% | 45.45% | 45.45% | 0.3755 | 0.3672 |
| **User-Based CF Cosine (Tất cả n=11)** | **36.36%** | **45.45%** | **63.64%** | **72.73%** | **0.5237** | **0.4606** |
| **User-Based CF Cosine (Ý định tích cực `weight >= 2.0`, n=11)** | **36.36%** | **45.45%** | **63.64%** | **72.73%** | **0.5237** | **0.4606** |

### Kiểm Định Ý Nghĩa Thống Kê
- **95% Bootstrap CI cho HR@8 (n=11)**: `[45.45%, 100.00%]`
- **95% Bootstrap CI cho MRR**: `[0.2363, 0.7121]`
- **Permutation Test p-value (so với Random Baseline)**: `p = 0.0005` (Có ý nghĩa thống kê rất cao (p < 0.01))

## 3. Ma Trận Độ Tương Đồng Cosine Giữa Các Người Dùng

| User | U3 | U4 | U9 | U11 |
|---|---:|---:|---:|---:|
| **U3** (Huy Trường) | 1.000 | 0.000 | 0.277 | 0.000 |
| **U4** (huy) | 0.000 | 1.000 | 0.392 | 0.000 |
| **U9** (Huy Phan) | 0.277 | 0.392 | 1.000 | 0.555 |
| **U11** (Yuji Yeo) | 0.000 | 0.000 | 0.555 | 1.000 |

## 4. Độ Nhạy Tham Số Láng Giềng (`top_k_neighbors`)

| `top_k_neighbors` | HR@3 | HR@5 | HR@8 | NDCG@8 | MRR |
|---:|---:|---:|---:|---:|---:|
| 1 | 18.18% | 36.36% | 45.45% | 0.2510 | 0.1879 |
| 2 | 18.18% | 36.36% | 45.45% | 0.2510 | 0.1879 |
| 3 | 45.45% | 63.64% | 72.73% | 0.5237 | 0.4606 |
| 5 | 45.45% | 63.64% | 72.73% | 0.5237 | 0.4606 |
| 10 | 45.45% | 63.64% | 72.73% | 0.5237 | 0.4606 |
| 20 | 45.45% | 63.64% | 72.73% | 0.5237 | 0.4606 |

## 5. Kết Quả Chi Tiết Theo Từng Người Dùng

| User ID | Tên người dùng | Tổng tương tác | Trúng Top-8 | HR@8 | Tương tác tích cực (`>=2.0`) | Trúng Top-8 (Tích cực) |
|---:|---|---:|---:|---:|---:|---:|
| 3 | Huy Trường | 2 | 2 | 100.00% | 2 | 2 |
| 9 | Huy Phan | 7 | 4 | 57.14% | 7 | 4 |
| 11 | Yuji Yeo | 2 | 2 | 100.00% | 2 | 2 |

## 6. Phân Tích & Kết Luận Độ Tin Cậy

- Mô hình User-Based Collaborative Filtering (Cosine Similarity) đạt **HR@8 = 72.73%** (**MRR = 0.4606**, **NDCG@8 = 0.5237**), vượt trội rõ rệt so với Popularity Baseline (**45.45%**) và Random Baseline (**21.24%**) với mức ý nghĩa thống kê `p = 0.0005`.
- Trên nhóm tương tác ý định rõ ràng (`weight >= 2.0`: xem lâu >= 50s, yêu thích, đánh giá tốt, mua hàng), mô hình đạt **HR@8 = 72.73%** (8/11 trường hợp).
- Các trường hợp không dự đoán được bằng CF thuần túy là những sản phẩm mới chỉ có duy nhất 1 người dùng tương tác (item cold-start), điều này giải thích vì sao hệ thống Hybrid của dự án kết hợp thêm Content-Based và Popularity là hoàn toàn hợp lý.

"""
Kiểm thử đơn vị cho mô hình UserBasedCosineCF & kiểm chứng độ tin cậy trên artifact đã huấn luyện.
Chạy độc lập trong sandbox (không ghi/sửa bất kỳ bảng MySQL nào).
"""

import json
import os
import tempfile
import unittest

import numpy as np
import pandas as pd

from collaborative_model import (
    UserBasedCosineCF,
    evaluate_collaborative_model,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, 'models', 'cf_cosine_model.pkl')
REPORT_PATH = os.path.join(BASE_DIR, 'models', 'evaluation_report.json')


class TestUserBasedCosineCF(unittest.TestCase):
    def test_exact_cosine_similarity_and_prediction_formula(self):
        # User 1 và User 2 cùng tương tác item 10 & 20; User 2 còn tương tác item 30 (weight=5.0)
        df_inter = pd.DataFrame([
            {'user_id': 1, 'product_id': 10, 'weight': 5.0},
            {'user_id': 1, 'product_id': 20, 'weight': 2.0},
            {'user_id': 2, 'product_id': 10, 'weight': 5.0},
            {'user_id': 2, 'product_id': 20, 'weight': 2.0},
            {'user_id': 2, 'product_id': 30, 'weight': 5.0},
            {'user_id': 3, 'product_id': 40, 'weight': 5.0},
        ])

        model = UserBasedCosineCF(top_k_neighbors=20, min_neighbor_rating=2.0).fit(df_inter)

        # Kiểm tra sim(1, 2) = (5*5 + 2*2) / (sqrt(29) * sqrt(25+4+25)) = 29 / sqrt(29 * 54)
        expected_sim_1_2 = 29.0 / np.sqrt(29.0 * 54.0)
        neighbors_1 = model.get_similar_users(1)
        self.assertEqual(len(neighbors_1), 1)
        self.assertEqual(neighbors_1[0][0], 2)
        self.assertAlmostEqual(neighbors_1[0][1], expected_sim_1_2, places=6)

        preds_1 = model.predict_for_user(1, limit=5)
        self.assertEqual(len(preds_1), 1)
        self.assertEqual(preds_1[0]['product_id'], 30)
        self.assertAlmostEqual(preds_1[0]['collaborative_score'], expected_sim_1_2 * 5.0, places=3)
        self.assertAlmostEqual(preds_1[0]['predicted_rating'], 5.0, places=3)

    def test_save_and_load_preserves_predictions(self):
        df_inter = pd.DataFrame([
            {'user_id': 1, 'product_id': 1, 'weight': 5.0},
            {'user_id': 1, 'product_id': 2, 'weight': 3.0},
            {'user_id': 2, 'product_id': 1, 'weight': 5.0},
            {'user_id': 2, 'product_id': 3, 'weight': 5.0},
            {'user_id': 3, 'product_id': 2, 'weight': 3.0},
            {'user_id': 3, 'product_id': 4, 'weight': 4.0},
        ])
        model = UserBasedCosineCF().fit(df_inter)
        with tempfile.TemporaryDirectory() as tmpdir:
            path = os.path.join(tmpdir, 'test_model.pkl')
            model.save(path)
            loaded = UserBasedCosineCF.load(path)
            self.assertEqual(model.predict_for_user(1), loaded.predict_for_user(1))
            self.assertEqual(model.training_stats, loaded.training_stats)

    def test_evaluate_leave_one_out_beats_random(self):
        # Tạo ma trận có cấu trúc 2 nhóm người dùng để xác nhận LOO-CV hoạt động đúng
        rows = []
        for u in [1, 2, 3]:
            for p in [101, 102, 103]:
                rows.append({'user_id': u, 'product_id': p, 'weight': 5.0})
        for u in [4, 5, 6]:
            for p in [201, 202, 203]:
                rows.append({'user_id': u, 'product_id': p, 'weight': 5.0})

        df_inter = pd.DataFrame(rows)
        df_prods = pd.DataFrame([
            {'id': pid, 'name': f'Phone {pid}', 'view_count': 10, 'rating': 4.5, 'hot': 0, 'best_selling': 0}
            for pid in [101, 102, 103, 201, 202, 203, 301, 302, 303, 304, 305, 306]
        ])

        report = evaluate_collaborative_model(df_inter, df_prods, k_values=(1, 3, 5, 8))
        self.assertGreater(report['cf_all_interactions']['top_k']['8']['hit_rate'], report['random_baseline']['top_k']['8']['hit_rate'])
        self.assertAlmostEqual(report['cf_all_interactions']['top_k']['3']['hit_rate'], 1.0, places=4)

    def test_trained_project_artifacts_exist_and_are_valid(self):
        self.assertTrue(os.path.exists(MODEL_PATH), 'Phải tồn tại file cf_cosine_model.pkl đã huấn luyện')
        self.assertTrue(os.path.exists(REPORT_PATH), 'Phải tồn tại file evaluation_report.json')

        model = UserBasedCosineCF.load(MODEL_PATH)
        self.assertGreaterEqual(model.training_stats['num_users'], 4)
        self.assertGreaterEqual(model.training_stats['num_interactions'], 11)

        # Kiểm tra gợi ý cho user thực tế (VD user_id=11) không trùng với item đã mua
        seen_11 = model.get_user_interacted_items(11)
        preds_11 = model.predict_for_user(11, limit=8)
        self.assertTrue(len(preds_11) > 0)
        for p in preds_11:
            self.assertNotIn(p['product_id'], seen_11)

        with open(REPORT_PATH, 'r', encoding='utf-8') as f:
            rep = json.load(f)
        ev = rep['evaluation']
        self.assertGreater(ev['cf_all_interactions']['top_k']['8']['hit_rate'], ev['popularity_baseline_all']['top_k']['8']['hit_rate'])
        self.assertTrue(ev['statistical_reliability']['statistically_significant_p001'])


if __name__ == '__main__':
    unittest.main(verbosity=2)

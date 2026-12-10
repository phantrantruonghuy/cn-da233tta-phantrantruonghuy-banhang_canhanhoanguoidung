const mockPersonalizationRepo = {
    getPopularProducts: jest.fn(),
    getUserInteractedProductIds: jest.fn(),
    getUserPurchasedProductIds: jest.fn(),
    getUserInteractedProducts: jest.fn(),
    getPreference: jest.fn(),
    getAllActiveProducts: jest.fn(),
    getCollaborativeRecommendationsByCosine: jest.fn(),
    updatePreference: jest.fn()
};

jest.mock('../../src/repositories/personalization.repository', () => mockPersonalizationRepo);
jest.mock('../../src/repositories/product.repository', () => ({}));
jest.mock('../../src/repositories/user.repository', () => ({}));
jest.mock('../../src/models', () => ({ Product: {} }));

const personalizationService = require('../../src/services/personalization.service');

describe('PersonalizationService.recommendByHybrid (Weighted Hybrid)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockPersonalizationRepo.getUserInteractedProducts.mockResolvedValue([]);
        mockPersonalizationRepo.getPreference.mockResolvedValue({
            favoriteBrands: ['Apple'],
            minBudget: 15000000,
            maxBudget: 35000000,
            surveyData: {}
        });
    });

    test('kết hợp có trọng số 35% Lọc cộng tác + 45% Lọc nội dung + 20% Độ phổ biến khi đủ dữ liệu', async () => {
        mockPersonalizationRepo.getUserPurchasedProductIds.mockResolvedValue([1]);
        mockPersonalizationRepo.getUserInteractedProductIds.mockResolvedValue([1]);
        mockPersonalizationRepo.getCollaborativeRecommendationsByCosine.mockResolvedValue([
            { id: 10, name: 'iPhone 16 Pro', collaborativeScore: 10, cosineSimilarity: 0.9, matchReasons: ['Cùng gu'] }
        ]);
        mockPersonalizationRepo.getAllActiveProducts.mockResolvedValue([
            { id: 10, name: 'iPhone 16 Pro', brand: 'Apple', price: 28000000, rating: 5, specs: {} },
            { id: 20, name: 'Galaxy S24', brand: 'Samsung', price: 20000000, rating: 4.5, specs: {} }
        ]);
        mockPersonalizationRepo.getPopularProducts.mockResolvedValue([
            { id: 10, name: 'iPhone 16 Pro', popularityScore: 100 },
            { id: 20, name: 'Galaxy S24', popularityScore: 80 }
        ]);

        const results = await personalizationService.recommendByHybrid(9, 8);

        expect(results.length).toBe(2);
        expect(results[0].id).toBe(10);
        expect(results[0].recommendationSource).toBe('hybrid');
        expect(results[0].recommendationSources).toEqual(['collaborative', 'content', 'popularity']);
        expect(results[0].hybridWeights).toEqual({ collaborative: 0.35, content: 0.45, popularity: 0.20 });
        expect(results[0].hybridScore).toBeGreaterThan(results[1].hybridScore);
    });

    test('tự động chuyển sang trọng số Cold-Start (70% Nội dung + 30% Phổ biến) khi chưa có láng giềng cộng tác', async () => {
        mockPersonalizationRepo.getUserPurchasedProductIds.mockResolvedValue([]);
        mockPersonalizationRepo.getUserInteractedProductIds.mockResolvedValue([]);
        mockPersonalizationRepo.getCollaborativeRecommendationsByCosine.mockResolvedValue([]);
        mockPersonalizationRepo.getAllActiveProducts.mockResolvedValue([
            { id: 11, name: 'iPhone 15', brand: 'Apple', price: 20000000, rating: 5, specs: {} }
        ]);
        mockPersonalizationRepo.getPopularProducts.mockResolvedValue([
            { id: 11, name: 'iPhone 15', popularityScore: 60 }
        ]);

        const results = await personalizationService.recommendByHybrid(2, 8);

        expect(results.length).toBe(1);
        expect(results[0].hybridWeights).toEqual({ collaborative: 0, content: 0.7, popularity: 0.3 });
        expect(results[0].recommendationSources).toEqual(['content', 'popularity']);
    });

    test('khách vãng lai (userId=null) dùng 100% Độ phổ biến trong Hybrid', async () => {
        mockPersonalizationRepo.getPopularProducts.mockResolvedValue([
            { id: 30, name: 'Xiaomi 14', popularityScore: 95 }
        ]);

        const results = await personalizationService.recommendByHybrid(null, 8);

        expect(results.length).toBe(1);
        expect(results[0].hybridWeights).toEqual({ collaborative: 0, content: 0, popularity: 1 });
        expect(results[0].recommendationSources).toEqual(['popularity']);
    });

    test('tài khoản đăng nhập chưa khảo sát và chưa tương tác không tạo 70% Lọc nội dung ảo mà về 100% Độ phổ biến', async () => {
        mockPersonalizationRepo.getPreference.mockResolvedValue({
            favoriteBrands: [],
            minBudget: 0,
            maxBudget: 0,
            surveyData: {}
        });
        mockPersonalizationRepo.getUserPurchasedProductIds.mockResolvedValue([]);
        mockPersonalizationRepo.getUserInteractedProductIds.mockResolvedValue([]);
        mockPersonalizationRepo.getUserInteractedProducts.mockResolvedValue([]);
        mockPersonalizationRepo.getAllActiveProducts.mockResolvedValue([
            { id: 30, name: 'Xiaomi 14', brand: 'Xiaomi', price: 19990000, rating: 4.9, specs: {} }
        ]);
        mockPersonalizationRepo.getPopularProducts.mockResolvedValue([
            { id: 30, name: 'Xiaomi 14', brand: 'Xiaomi', price: 19990000, popularityScore: 50 }
        ]);

        const results = await personalizationService.recommendByHybrid(13, 8);

        expect(results[0].hybridWeights).toEqual({ collaborative: 0, content: 0, popularity: 1 });
        expect(results[0].hybridBreakdown.content.normalized).toBe(0);
    });

    test('Lọc nội dung phạt mạnh sản phẩm vượt xa ngân sách (35 triệu khi ngân sách <= 7 triệu)', () => {
        const criteria = {
            favoriteBrands: ['Apple'],
            minBudget: 0,
            maxBudget: 7000000,
            usageNeeds: ['daily'],
            ramStorageLevel: 'basic',
            screenPreference: 'large'
        };
        const iphone35M = personalizationService.scoreProductByCriteria({
            id: 9, name: 'iPhone 16 Pro Max', brand: 'Apple', price: 34990000, ram: 8, storage: 256, rating: 5, specs: { 'Màn hình': '6.9"' }
        }, criteria);
        const budgetPhone = personalizationService.scoreProductByCriteria({
            id: 28, name: 'Xiaomi Redmi Note 13', brand: 'Xiaomi', price: 4390000, ram: 6, storage: 128, rating: 4.8, specs: { 'Màn hình': '6.67"' }
        }, criteria);

        expect(budgetPhone.matchScore).toBeGreaterThan(iphone35M.matchScore);
    });

    test('getProductRecommendationTags lọc bỏ sản phẩm đã mua và sản phẩm điểm thấp khỏi hybridProducts', async () => {
        mockPersonalizationRepo.getUserPurchasedProductIds.mockResolvedValue([10]);
        mockPersonalizationRepo.getUserInteractedProductIds.mockResolvedValue([10]);
        mockPersonalizationRepo.getCollaborativeRecommendationsByCosine.mockResolvedValue([
            { id: 11, name: 'iPhone 16', brand: 'Apple', price: 22990000, collaborativeScore: 10, cosineSimilarity: 0.7, matchReasons: ['Cùng gu'] }
        ]);
        mockPersonalizationRepo.getAllActiveProducts.mockResolvedValue([
            { id: 10, name: 'iPhone 15 Pro Max', brand: 'Apple', price: 29990000, rating: 5, specs: {} },
            { id: 11, name: 'iPhone 16', brand: 'Apple', price: 22990000, rating: 4.9, specs: {} },
            { id: 12, name: 'iPhone 15', brand: 'Apple', price: 19690000, rating: 4.9, specs: {} },
            { id: 13, name: 'iPhone 14', brand: 'Apple', price: 16490000, rating: 4.8, specs: {} },
            { id: 14, name: 'iPhone 13', brand: 'Apple', price: 13690000, rating: 4.9, specs: {} },
            { id: 99, name: 'Cheap NonMatch', brand: 'Realme', price: 3000000, rating: 4.0, specs: {} }
        ]);
        mockPersonalizationRepo.getPopularProducts.mockResolvedValue([
            { id: 10, name: 'iPhone 15 Pro Max', brand: 'Apple', price: 29990000, popularityScore: 90 },
            { id: 11, name: 'iPhone 16', brand: 'Apple', price: 22990000, popularityScore: 70 },
            { id: 12, name: 'iPhone 15', brand: 'Apple', price: 19690000, popularityScore: 60 },
            { id: 13, name: 'iPhone 14', brand: 'Apple', price: 16490000, popularityScore: 50 },
            { id: 14, name: 'iPhone 13', brand: 'Apple', price: 13690000, popularityScore: 40 },
            { id: 99, name: 'Cheap NonMatch', brand: 'Realme', price: 3000000, popularityScore: 5 }
        ]);

        const meta = await personalizationService.getProductRecommendationTags(9);

        expect(meta.isPersonalized).toBe(true);
        expect(meta.preferredBrands).toEqual(['Apple']);
        // Sản phẩm đã mua (10) và sản phẩm trái gu (99) không nằm trong hybridProducts đã lọc
        const filteredIds = meta.hybridProducts.map(p => p.id);
        expect(filteredIds).not.toContain(10);
        expect(filteredIds).not.toContain(99);
        expect(filteredIds).toContain(11);
        // Sản phẩm trái gu và không phổ biến (99) KHÔNG bị gắn nhãn bừa trong tagsByProductId
        expect(meta.tagsByProductId['99']).toBeUndefined();
        expect(meta.tagsByProductId['11']).toBeDefined();
    });

    test('Lọc cộng tác thuần 1 tiêu chí mua hàng: chưa có đơn mua trả về [] và không bù từ Lọc nội dung', async () => {
        mockPersonalizationRepo.getUserPurchasedProductIds.mockResolvedValue([]);
        const emptyRes = await personalizationService.recommendByCollaborative(13, 8);
        expect(emptyRes).toEqual([]);

        mockPersonalizationRepo.getUserPurchasedProductIds.mockResolvedValue([15]);
        mockPersonalizationRepo.getCollaborativeRecommendationsByCosine.mockResolvedValue([
            { id: 31, name: 'OPPO Find N3', collaborativeScore: 10.6, cosineSimilarity: 0.35, recommendationSource: 'collaborative' }
        ]);
        const pureRes = await personalizationService.recommendByCollaborative(11, 8);
        expect(pureRes.length).toBe(1);
        expect(pureRes[0].id).toBe(31);
        expect(pureRes[0].recommendationSource).toBe('collaborative');
    });

    test('applyBrandExplorationSplit tôn trọng chặt khung ngân sách khảo sát, không nhồi máy vượt xa ngân sách cùng hãng', () => {
        const products = [
            { id: 21, name: 'Galaxy A35', brand: 'Samsung', price: 6741000, matchScore: 90 },
            { id: 22, name: 'Galaxy A15', brand: 'Samsung', price: 4490000, matchScore: 88 },
            { id: 28, name: 'Redmi Note 13', brand: 'Xiaomi', price: 4390000, matchScore: 76 },
            { id: 46, name: 'Realme C67', brand: 'Realme', price: 4590000, matchScore: 74 },
            { id: 40, name: 'Vivo Y100', brand: 'Vivo', price: 6111000, matchScore: 72 },
            { id: 35, name: 'OPPO A38', brand: 'OPPO', price: 3990000, matchScore: 70 },
            { id: 47, name: 'Realme C65', brand: 'Realme', price: 3690000, matchScore: 68 },
            { id: 29, name: 'Redmi 13', brand: 'Xiaomi', price: 3890000, matchScore: 66 },
            { id: 18, name: 'Galaxy S24+', brand: 'Samsung', price: 21990000, matchScore: 45 },
            { id: 17, name: 'Galaxy Z Flip6', brand: 'Samsung', price: 24990000, matchScore: 42 }
        ];

        const result = personalizationService.applyBrandExplorationSplit(
            products,
            ['Samsung'],
            8,
            { minBudget: 0, maxBudget: 7000000 }
        );

        expect(result.length).toBe(8);
        // 2 máy Samsung đúng ngân sách đứng đầu
        expect(result[0].id).toBe(21);
        expect(result[1].id).toBe(22);
        // Toàn bộ 8 máy đều nằm trong ngân sách <= 7 triệu, KHÔNG nhồi S24+ (21.99M) hay Z Flip6 (24.99M)
        expect(result.every(p => p.price <= 7000000)).toBe(true);
        expect(result.map(p => p.id)).not.toContain(18);
        expect(result.map(p => p.id)).not.toContain(17);
    });
});

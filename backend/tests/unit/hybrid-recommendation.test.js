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
});

jest.mock('../../src/models', () => {
    const mockProductModel = {
        create: jest.fn(async (data) => ({ ...data })),
        findByPk: jest.fn()
    };
    const mockAccessoryModel = {
        create: jest.fn(async (data) => ({ ...data })),
        findByPk: jest.fn()
    };
    return {
        Product: mockProductModel,
        Accessory: mockAccessoryModel,
        sequelize: {
            where: jest.fn(),
            col: jest.fn()
        }
    };
});

jest.mock('../../src/repositories/personalization.repository', () => ({}));

const { Product, Accessory } = require('../../src/models');
const productRepo = require('../../src/repositories/product.repository');
const accessoryRepo = require('../../src/repositories/accessory.repository');

describe('10% Promotional Pricing Sync (Product & Accessory)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('Product create without promo keeps single base price with oldPrice=0, discount=0', async () => {
        const created = await productRepo.create({
            name: 'iPhone 16',
            brand: 'Apple',
            basePrice: 20000000,
            isPromo: false,
            image: '/uploads/test.jpg'
        });

        expect(created.price).toBe(20000000);
        expect(created.oldPrice).toBe(0);
        expect(created.discount).toBe(0);
    });

    test('Product create with 10% promo sets oldPrice=basePrice, price=90%, discount=10', async () => {
        const created = await productRepo.create({
            name: 'iPhone 16 Pro Max',
            brand: 'Apple',
            basePrice: 30000000,
            isPromo: true,
            image: '/uploads/test.jpg'
        });

        expect(created.oldPrice).toBe(30000000);
        expect(created.price).toBe(27000000);
        expect(created.discount).toBe(10);
    });

    test('Re-saving a promoted product does NOT double-discount and partial update preserves promo', async () => {
        const record = {
            id: 1,
            name: 'OPPO Find N3',
            price: 27000000,
            oldPrice: 30000000,
            discount: 10,
            stock: 20,
            update: jest.fn(async function (patch) {
                Object.assign(this, patch);
                return this;
            })
        };
        Product.findByPk.mockResolvedValue(record);

        // 1. Re-save with same basePrice=30000000 & isPromo=true -> stays 27000000 (not 24300000)
        await productRepo.update(1, { basePrice: 30000000, isPromo: true });
        expect(record.price).toBe(27000000);
        expect(record.oldPrice).toBe(30000000);
        expect(record.discount).toBe(10);

        // 2. Partial update (e.g. toggling isActive or stock) preserves promo pricing
        await productRepo.update(1, { isActive: false });
        expect(record.isActive).toBe(false);
        expect(record.price).toBe(27000000);
        expect(record.oldPrice).toBe(30000000);
        expect(record.discount).toBe(10);

        // 3. Turning off promo restores original basePrice=30000000
        await productRepo.update(1, { basePrice: 30000000, isPromo: false });
        expect(record.price).toBe(30000000);
        expect(record.oldPrice).toBe(0);
        expect(record.discount).toBe(0);
    });

    test('Accessory promo toggle applies exact 10% discount and restores base price cleanly', async () => {
        const created = await accessoryRepo.create({
            name: 'AirPods Pro 2',
            type: 'earphone',
            brand: 'Apple',
            basePrice: 5000000,
            isPromo: true,
            image: '/uploads/acc.jpg'
        });

        expect(created.oldPrice).toBe(5000000);
        expect(created.price).toBe(4500000);

        const accRecord = {
            id: 2,
            name: 'AirPods Pro 2',
            type: 'earphone',
            brand: 'Apple',
            price: 4500000,
            oldPrice: 5000000,
            stock: 30,
            update: jest.fn(async function (patch) {
                Object.assign(this, patch);
                return this;
            })
        };
        Accessory.findByPk.mockResolvedValue(accRecord);

        // Partial update preserves promo
        await accessoryRepo.update(2, { isActive: true });
        expect(accRecord.price).toBe(4500000);
        expect(accRecord.oldPrice).toBe(5000000);

        // Turn off promo -> restores 5000000
        await accessoryRepo.update(2, { basePrice: 5000000, isPromo: false });
        expect(accRecord.price).toBe(5000000);
        expect(accRecord.oldPrice).toBe(0);
    });
});

import crypto from 'crypto';
import 'dotenv/config';
import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding the database...');

  // The admin's password is never written in the code. Set ADMIN_PASSWORD, or
  // read the generated one from the output the first time this runs.
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@wholesync.co.ke').toLowerCase();
  if (await prisma.user.findUnique({ where: { email: adminEmail } })) {
    console.log(`Admin ${adminEmail} already exists, left as it is.`);
  } else {
    const chosen = process.env.ADMIN_PASSWORD;
    if (chosen && chosen.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
    const password = chosen || crypto.randomBytes(12).toString('base64url');
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(password, 12),
        name: 'Admin User',
        company: 'WholesSync Electronics',
        role: 'ADMIN',
      },
    });
    console.log(`Admin created: ${adminEmail}`);
    if (!chosen) console.log(`Generated admin password (shown once, save it now): ${password}`);
  }

  // Seed products
  const products: Prisma.ProductUncheckedCreateInput[] = [
    {
      name: 'Dell Latitude 5540',
      brand: 'Dell',
      model: 'Latitude 5540',
      category: "LAPTOP",
      description: 'Business-grade laptop with 13th Gen Intel Core i5, ideal for enterprise deployments.',
      specs: { processor: 'Intel Core i5-1345U', ram: '16GB DDR4', storage: '512GB SSD', display: '15.6" FHD', os: 'Windows 11 Pro', battery: '54Whr' },
      priceUnit: 185000,
      priceBulk: 172000,
      bulkMinQty: 10,
      stockQty: 85,
      sku: 'DELL-LAT-5540-I5',
      isFeatured: true,
    },
    {
      name: 'HP EliteBook 840 G10',
      brand: 'HP',
      model: 'EliteBook 840 G10',
      category: "LAPTOP",
      description: 'Slim business laptop with enterprise security features and AI performance.',
      specs: { processor: 'Intel Core i7-1355U', ram: '32GB DDR5', storage: '1TB SSD', display: '14" FHD IPS', os: 'Windows 11 Pro', battery: '51Whr' },
      priceUnit: 225000,
      priceBulk: 210000,
      bulkMinQty: 5,
      stockQty: 42,
      sku: 'HP-EB-840G10-I7',
      isFeatured: true,
    },
    {
      name: 'Lenovo ThinkPad X1 Carbon Gen 11',
      brand: 'Lenovo',
      model: 'ThinkPad X1 Carbon Gen 11',
      category: "LAPTOP",
      description: 'Ultralight premium business laptop, carbon fiber chassis, MIL-SPEC tested.',
      specs: { processor: 'Intel Core i7-1365U', ram: '32GB LPDDR5', storage: '1TB NVMe SSD', display: '14" 2.8K OLED', os: 'Windows 11 Pro', weight: '1.12kg' },
      priceUnit: 320000,
      priceBulk: 295000,
      bulkMinQty: 5,
      stockQty: 20,
      sku: 'LEN-X1C-G11-I7',
    },
    {
      name: 'Dell OptiPlex 7010 SFF',
      brand: 'Dell',
      model: 'OptiPlex 7010 SFF',
      category: "DESKTOP",
      description: 'Small form factor desktop for office deployments. Reliable and upgradeable.',
      specs: { processor: 'Intel Core i5-13500', ram: '16GB DDR4', storage: '512GB SSD', formFactor: 'Small Form Factor', ports: 'USB-A x6, USB-C x2, HDMI, DP', os: 'Windows 11 Pro' },
      priceUnit: 145000,
      priceBulk: 130000,
      bulkMinQty: 10,
      stockQty: 60,
      sku: 'DELL-OPT-7010-SFF',
      isFeatured: true,
    },
    {
      name: 'HP ProDesk 600 G9 MT',
      brand: 'HP',
      model: 'ProDesk 600 G9',
      category: "DESKTOP",
      description: 'Mid-tower corporate desktop with expandability for growing businesses.',
      specs: { processor: 'Intel Core i7-12700', ram: '32GB DDR4', storage: '512GB SSD + 2TB HDD', formFactor: 'Micro Tower', os: 'Windows 11 Pro' },
      priceUnit: 195000,
      priceBulk: 178000,
      bulkMinQty: 5,
      stockQty: 35,
      sku: 'HP-PD-600G9-MT',
    },
    {
      name: 'HP Z4 G5 Workstation',
      brand: 'HP',
      model: 'Z4 G5',
      category: "WORKSTATION",
      description: 'High-performance workstation for engineering, 3D rendering, and data science.',
      specs: { processor: 'Intel Xeon W3-2435', ram: '64GB ECC DDR5', storage: '2TB NVMe SSD', gpu: 'NVIDIA RTX A4000 16GB', os: 'Windows 11 Pro for Workstations' },
      priceUnit: 780000,
      priceBulk: 720000,
      bulkMinQty: 3,
      stockQty: 12,
      sku: 'HP-Z4-G5-XEON',
      isFeatured: true,
    },
    {
      name: 'Dell Precision 5860 Tower',
      brand: 'Dell',
      model: 'Precision 5860',
      category: "WORKSTATION",
      description: 'Tower workstation for intensive CAD, media production, and ML workloads.',
      specs: { processor: 'Intel Xeon W5-2445', ram: '128GB ECC DDR5', storage: '4TB NVMe SSD', gpu: 'NVIDIA RTX A5000 24GB', os: 'Windows 11 Pro for Workstations' },
      priceUnit: 1250000,
      priceBulk: 1150000,
      bulkMinQty: 2,
      stockQty: 6,
      sku: 'DELL-P5860-XEON',
    },
    {
      name: 'Samsung 55" 4K Business TV',
      brand: 'Samsung',
      model: 'BE55C-H',
      category: "TELEVISION",
      description: 'Commercial-grade 4K display for boardrooms, lobbies, and digital signage.',
      specs: { display: '55" 4K UHD', resolution: '3840x2160', brightness: '300nit', connectivity: 'HDMI x3, USB x2, WiFi, BT', usage: 'Commercial Display' },
      priceUnit: 125000,
      priceBulk: 110000,
      bulkMinQty: 5,
      stockQty: 28,
      sku: 'SAM-BE55C-4K',
      isFeatured: true,
    },
    {
      name: 'LG 65" QNED 4K TV',
      brand: 'LG',
      model: 'QNED816RE',
      category: "TELEVISION",
      description: 'QNED technology for vibrant colors. Ideal for retail and hospitality.',
      specs: { display: '65" QNED 4K', resolution: '3840x2160', hdr: 'HDR10 Pro, HLG', smartTv: 'webOS 23', connectivity: 'HDMI 2.1 x4, USB x3, WiFi 5' },
      priceUnit: 165000,
      priceBulk: 148000,
      bulkMinQty: 3,
      stockQty: 18,
      sku: 'LG-QNED816-65',
    },
    {
      name: 'Samsung Galaxy A54 5G',
      brand: 'Samsung',
      model: 'Galaxy A54 5G',
      category: "PHONE",
      description: 'Mid-range 5G smartphone with excellent camera system. Best bulk seller.',
      specs: { processor: 'Exynos 1380', ram: '8GB', storage: '256GB', display: '6.4" Super AMOLED FHD+', camera: '50MP + 12MP + 5MP', battery: '5000mAh', os: 'Android 13' },
      priceUnit: 42000,
      priceBulk: 36000,
      bulkMinQty: 20,
      stockQty: 200,
      sku: 'SAM-A54-5G-256',
      isFeatured: true,
    },
    {
      name: 'iPhone 15 Pro',
      brand: 'Apple',
      model: 'iPhone 15 Pro',
      category: "PHONE",
      description: 'Apple flagship with A17 Pro chip and titanium build. High demand.',
      specs: { processor: 'A17 Pro', ram: '8GB', storage: '256GB', display: '6.1" Super Retina XDR ProMotion', camera: '48MP Main + 12MP Ultra Wide + 12MP Tele', battery: '3274mAh', os: 'iOS 17' },
      priceUnit: 185000,
      priceBulk: 170000,
      bulkMinQty: 10,
      stockQty: 45,
      sku: 'APPLE-IP15PRO-256',
    },
    {
      name: 'Tecno Camon 20 Pro',
      brand: 'Tecno',
      model: 'Camon 20 Pro',
      category: "PHONE",
      description: 'Africa-optimized smartphone with large battery and portrait camera.',
      specs: { processor: 'MediaTek Helio G99', ram: '8GB', storage: '256GB', display: '6.67" AMOLED FHD+', camera: '108MP + 13MP + 2MP', battery: '5000mAh', os: 'Android 13 (HiOS 13)' },
      priceUnit: 28000,
      priceBulk: 23500,
      bulkMinQty: 20,
      stockQty: 150,
      sku: 'TEC-C20PRO-256',
      isFeatured: true,
    },
    {
      name: 'iPad Air 5th Gen',
      brand: 'Apple',
      model: 'iPad Air (5th Gen)',
      category: "TABLET",
      description: 'Powerful M1-chip tablet for business productivity and creative work.',
      specs: { chip: 'Apple M1', ram: '8GB', storage: '256GB', display: '10.9" Liquid Retina', camera: '12MP Wide', connectivity: 'WiFi 6, USB-C', os: 'iPadOS 17' },
      priceUnit: 95000,
      priceBulk: 86000,
      bulkMinQty: 5,
      stockQty: 30,
      sku: 'APPLE-IPAD-AIR5-256',
      isFeatured: true,
    },
    {
      name: 'Samsung Galaxy Tab S9',
      brand: 'Samsung',
      model: 'Galaxy Tab S9',
      category: "TABLET",
      description: 'Android tablet with Snapdragon 8 Gen 2 and stunning AMOLED display.',
      specs: { processor: 'Snapdragon 8 Gen 2', ram: '12GB', storage: '256GB', display: '11" Dynamic AMOLED 2X 120Hz', camera: '13MP + 12MP front', battery: '8400mAh', os: 'Android 13, One UI 5.1' },
      priceUnit: 110000,
      priceBulk: 98000,
      bulkMinQty: 5,
      stockQty: 25,
      sku: 'SAM-TABS9-256',
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
  }

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { USER_ROLES } from "@/constants/roles";

/**
 * Seeder dữ liệu mẫu (idempotent) — T02.5.
 *
 * Seed: categories, products + product_images, website_settings mặc định, payment_settings mặc định.
 * KHÔNG seed ADMIN: tài khoản ADMIN chỉ được khởi tạo qua `prisma/bootstrap-admin.ts`.
 *
 * Vì `website_settings.updated_by` và `payment_settings.updated_by` tham chiếu tới User (bắt buộc),
 * phần cấu hình chỉ được seed khi đã có tài khoản ADMIN; nếu chưa có, script sẽ cảnh báo và bỏ qua
 * (chạy `npm run bootstrap:admin` trước rồi chạy lại seed).
 */

const IMAGE_ENDPOINT = "https://coresg-normal.trae.ai/api/ide/v1/text_to_image";

function image(prompt: string, size: "landscape_4_3" | "square" = "landscape_4_3"): string {
  return `${IMAGE_ENDPOINT}?prompt=${encodeURIComponent(prompt)}&image_size=${size}`;
}

type CategorySeed = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
};

type ProductSeed = {
  name: string;
  slug: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  price: number;
  unit: string;
  stockQuantity: number;
  origin: string;
  specifications: string;
  isFeatured: boolean;
  images: string[];
};

const categories: CategorySeed[] = [
  {
    name: "Rau củ tươi",
    slug: "rau-cu-tuoi",
    description: "Rau củ được thu hoạch trong ngày từ các vùng trồng sạch, đảm bảo độ tươi ngon.",
    imageUrl: image("fresh green vegetables from local farm, natural light, top view"),
  },
  {
    name: "Trái cây theo mùa",
    slug: "trai-cay-theo-mua",
    description: "Trái cây chín tự nhiên theo mùa, ngọt lành và an toàn cho sức khỏe.",
    imageUrl: image("seasonal fresh fruits basket, colorful, natural light"),
  },
  {
    name: "Gạo & ngũ cốc",
    slug: "gao-ngu-coc",
    description: "Gạo và ngũ cốc đặc sản vùng miền, hạt chắc, thơm dẻo.",
    imageUrl: image("rice grains and cereals in wooden bowls, warm light"),
  },
  {
    name: "Mật ong & đặc sản",
    slug: "mat-ong-dac-san",
    description: "Mật ong nguyên chất và đặc sản địa phương được chế biến thủ công.",
    imageUrl: image("natural honey jar with honeycomb, golden, warm light"),
  },
  {
    name: "Cà phê & trà",
    slug: "ca-phe-tra",
    description: "Cà phê rang xay và trà thơm từ vùng nguyên liệu nổi tiếng.",
    imageUrl: image("coffee beans and tea leaves on rustic table, warm tone"),
  },
  {
    name: "Gia vị & thảo mộc",
    slug: "gia-vi-thao-moc",
    description: "Gia vị và thảo mộc tự nhiên giúp món ăn thêm đậm đà.",
    imageUrl: image("assorted spices and herbs in bowls, top view"),
  },
];

const products: ProductSeed[] = [
  {
    name: "Cải ngọt hữu cơ",
    slug: "cai-ngot-huu-co",
    categorySlug: "rau-cu-tuoi",
    shortDescription: "Cải ngọt trồng hữu cơ, giòn ngọt, phù hợp nấu canh và xào.",
    description:
      "Cải ngọt hữu cơ được trồng theo tiêu chuẩn an toàn, không sử dụng thuốc bảo vệ thực vật hóa học. Rau được thu hoạch và giao trong ngày để giữ trọn độ giòn ngọt tự nhiên.",
    price: 22000,
    unit: "kg",
    stockQuantity: 120,
    origin: "Đà Lạt, Lâm Đồng",
    specifications: "Trọng lượng: 500g/bó; Bảo quản ngăn mát 3–5 ngày",
    isFeatured: true,
    images: [
      image("fresh organic bok choy, green leaves, clean background"),
      image("bunch of fresh green leafy vegetables on wooden table"),
    ],
  },
  {
    name: "Cà rốt Đà Lạt",
    slug: "ca-rot-da-lat",
    categorySlug: "rau-cu-tuoi",
    shortDescription: "Cà rốt Đà Lạt giòn, ngọt, giàu vitamin A.",
    description:
      "Cà rốt Đà Lạt củ to, màu cam đậm, vị ngọt tự nhiên. Thích hợp dùng cho salad, nước ép và các món hầm.",
    price: 26000,
    unit: "kg",
    stockQuantity: 90,
    origin: "Đà Lạt, Lâm Đồng",
    specifications: "Kích thước: 15–20cm; Bảo quản nơi khô mát",
    isFeatured: false,
    images: [image("bunch of fresh orange carrots with green tops, top view")],
  },
  {
    name: "Xoài cát Hoà Lộc",
    slug: "xoai-cat-hoa-loc",
    categorySlug: "trai-cay-theo-mua",
    shortDescription: "Xoài cát chín vàng, thịt dày, ngọt đậm đà.",
    description:
      "Xoài cát Hoà Lộc nổi tiếng với hương thơm đặc trưng, thịt quả vàng óng, vị ngọt thanh. Quả được tuyển chọn, đóng gói cẩn thận để giữ độ tươi khi vận chuyển.",
    price: 85000,
    unit: "kg",
    stockQuantity: 60,
    origin: "Tiền Giang",
    specifications: "Khối lượng: 0.8–1.2kg/quả; Độ chín: 80–90%",
    isFeatured: true,
    images: [
      image("ripe yellow mangoes on wooden table, tropical fruit"),
      image("sliced mango showing juicy yellow flesh"),
    ],
  },
  {
    name: "Bưởi da xanh",
    slug: "buoi-da-xanh",
    categorySlug: "trai-cay-theo-mua",
    shortDescription: "Bưởi da xanh mọng nước, tép hồng, vị ngọt thanh.",
    description:
      "Bưởi da xanh Bến Tre vỏ mỏng, múi mọng nước, tép hồng đẹp mắt, vị ngọt thanh không chua gắt.",
    price: 65000,
    unit: "quả",
    stockQuantity: 45,
    origin: "Bến Tre",
    specifications: "Khối lượng: 1.0–1.4kg/quả",
    isFeatured: false,
    images: [image("fresh green pomelo fruit cut in half on table")],
  },
  {
    name: "Gạo ST25",
    slug: "gao-st25",
    categorySlug: "gao-ngu-coc",
    shortDescription: "Gạo ST25 thơm dẻo, hạt dài trắng trong, đạt giải gạo ngon nhất thế giới.",
    description:
      "Gạo ST25 hạt dài, trắng trong, khi nấu chín cơm dẻo thơm mùi lá dứa tự nhiên. Phù hợp cho bữa ăn gia đình hằng ngày.",
    price: 210000,
    unit: "túi 5kg",
    stockQuantity: 200,
    origin: "Sóc Trăng",
    specifications: "Khối lượng: 5kg; Hạn dùng: 12 tháng",
    isFeatured: true,
    images: [
      image("white rice grains in burlap sack, close up"),
      image("bowl of cooked white rice, steam, warm light"),
    ],
  },
  {
    name: "Nếp cái hoa vàng",
    slug: "nep-cai-hoa-vang",
    categorySlug: "gao-ngu-coc",
    shortDescription: "Nếp cái hoa vàng dẻo thơm, dùng nấu xôi, làm bánh.",
    description:
      "Nếp cái hoa vàng hạt tròn mẩy, khi nấu chín dẻo quánh và thơm đặc trưng. Thích hợp nấu xôi, đồ chè và làm bánh truyền thống.",
    price: 32000,
    unit: "kg",
    stockQuantity: 150,
    origin: "Hải Dương",
    specifications: "Khối lượng: 1kg; Bảo quản nơi khô ráo",
    isFeatured: false,
    images: [image("glutinous rice grains in a bowl, top view")],
  },
  {
    name: "Mật ong rừng nguyên chất",
    slug: "mat-ong-rung-nguyen-chat",
    categorySlug: "mat-ong-dac-san",
    shortDescription: "Mật ong rừng nguyên chất, vị ngọt dịu, giàu dưỡng chất.",
    description:
      "Mật ong rừng được khai thác tự nhiên, không pha đường, giữ nguyên hương vị và dưỡng chất. Dùng pha nước ấm, chế biến món ăn hoặc làm đẹp.",
    price: 320000,
    unit: "chai 500ml",
    stockQuantity: 70,
    origin: "Tây Nguyên",
    specifications: "Dung tích: 500ml; Bảo quản nơi thoáng mát, tránh ánh nắng",
    isFeatured: true,
    images: [
      image("golden honey in glass jar with honey dipper, warm light"),
      image("natural honeycomb close up texture"),
    ],
  },
  {
    name: "Hạt điều rang muối",
    slug: "hat-dieu-rang-muoi",
    categorySlug: "mat-ong-dac-san",
    shortDescription: "Hạt điều rang muối giòn bùi, hạt to đều.",
    description:
      "Hạt điều Bình Phước được tuyển chọn loại 1, rang muối vừa ăn, giữ độ giòn bùi tự nhiên.",
    price: 260000,
    unit: "hộp 500g",
    stockQuantity: 110,
    origin: "Bình Phước",
    specifications: "Khối lượng: 500g; Hạn dùng: 6 tháng",
    isFeatured: false,
    images: [image("roasted cashew nuts in a bowl, top view")],
  },
  {
    name: "Cà phê Robusta rang xay",
    slug: "ca-phe-robusta-rang-xay",
    categorySlug: "ca-phe-tra",
    shortDescription: "Cà phê Robusta rang mộc, đậm vị, hậu ngọt.",
    description:
      "Cà phê Robusta Buôn Ma Thuột rang mộc không tẩm ướp, giữ trọn hương vị đậm đà đặc trưng của cà phê Việt Nam.",
    price: 145000,
    unit: "gói 500g",
    stockQuantity: 130,
    origin: "Buôn Ma Thuột, Đắk Lắk",
    specifications: "Khối lượng: 500g; Rang mộc 100%",
    isFeatured: true,
    images: [
      image("roasted coffee beans spilling from bag, warm brown"),
      image("cup of black coffee with steam on wooden table"),
    ],
  },
  {
    name: "Trà xanh Thái Nguyên",
    slug: "tra-xanh-thai-nguyen",
    categorySlug: "ca-phe-tra",
    shortDescription: "Trà xanh Thái Nguyên thơm đượm, vị chát dịu hậu ngọt.",
    description:
      "Trà xanh Thái Nguyên tuyển chọn búp non, sao suốt theo phương pháp truyền thống, nước xanh vàng, hương thơm cốm đặc trưng.",
    price: 180000,
    unit: "gói 200g",
    stockQuantity: 95,
    origin: "Thái Nguyên",
    specifications: "Khối lượng: 200g; Loại: trà búp 1 tôm 2 lá",
    isFeatured: false,
    images: [image("green tea leaves and a cup of green tea, natural light")],
  },
  {
    name: "Tiêu đen Phú Quốc",
    slug: "tieu-den-phu-quoc",
    categorySlug: "gia-vi-thao-moc",
    shortDescription: "Tiêu đen Phú Quốc hạt chắc, cay nồng thơm.",
    description:
      "Tiêu đen Phú Quốc hạt to đều, màu đen bóng, mùi thơm nồng đặc trưng. Dùng ướp và nêm nếm cho các món ăn.",
    price: 155000,
    unit: "hộp 250g",
    stockQuantity: 85,
    origin: "Phú Quốc, Kiên Giang",
    specifications: "Khối lượng: 250g; Độ ẩm < 13%",
    isFeatured: false,
    images: [image("black peppercorns in a wooden spoon, top view")],
  },
  {
    name: "Nghệ vàng nguyên chất",
    slug: "nghe-vang-nguyen-chat",
    categorySlug: "gia-vi-thao-moc",
    shortDescription: "Bột nghệ vàng nguyên chất, thơm nồng, tốt cho sức khỏe.",
    description:
      "Bột nghệ vàng được nghiền từ củ nghệ tươi, giữ nguyên hàm lượng curcumin. Dùng chế biến món ăn hoặc chăm sóc sức khỏe.",
    price: 95000,
    unit: "hộp 200g",
    stockQuantity: 100,
    origin: "Hưng Yên",
    specifications: "Khối lượng: 200g; Nguyên chất 100%",
    isFeatured: false,
    images: [image("turmeric powder and fresh turmeric roots, yellow tone")],
  },
];

const websiteSettings: Array<{ key: string; value: string }> = [
  { key: "site_name", value: "Nông sản địa phương" },
  { key: "site_logo", value: image("green leaf logo for local agriculture shop, minimalist", "square") },
  {
    key: "site_description",
    value: "Nông sản địa phương tươi ngon, rõ nguồn gốc — kết nối nông trại đến bàn ăn.",
  },
  {
    key: "home_banner",
    value: image("wide banner of fresh local farm produce at sunrise, vibrant green fields", "landscape_4_3"),
  },
  {
    key: "about_content",
    value:
      "Chúng tôi kết nối người tiêu dùng với nông sản địa phương tươi ngon, rõ nguồn gốc. Mỗi sản phẩm đều được tuyển chọn trực tiếp từ các vùng trồng và hộ sản xuất uy tín, góp phần nâng cao giá trị nông sản Việt.",
  },
  { key: "contact_phone", value: "1900 0000" },
  { key: "contact_email", value: "lienhe@nongsandiaphuong.vn" },
  { key: "contact_address", value: "123 Đường Nông Nghiệp, Phường 1, TP. Đà Lạt, Lâm Đồng" },
  {
    key: "footer_content",
    value: "Nông sản địa phương — Tươi ngon từ nông trại đến bàn ăn. Hotline: 1900 0000.",
  },
];

const paymentSetting = {
  bankCode: "VCB",
  bankName: "Ngân hàng TMCP Ngoại thương Việt Nam",
  accountNumber: "0123456789",
  accountName: "CONG TY NONG SAN DIA PHUONG",
  transferPrefix: "THANHTOAN",
  qrEnabled: true,
};

async function seedCatalog(): Promise<void> {
  const categoryIdBySlug = new Map<string, string>();

  for (const category of categories) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        imageUrl: category.imageUrl,
        isActive: true,
      },
      create: {
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: category.imageUrl,
        isActive: true,
      },
    });
    categoryIdBySlug.set(category.slug, record.id);
  }
  console.log(`[seed] Danh mục: ${categories.length} bản ghi (upsert).`);

  for (const product of products) {
    const categoryId = categoryIdBySlug.get(product.categorySlug);
    if (!categoryId) {
      throw new Error(`Không tìm thấy danh mục "${product.categorySlug}" cho sản phẩm "${product.name}".`);
    }

    const existing = await prisma.product.findUnique({ where: { slug: product.slug } });
    const productData = {
      name: product.name,
      categoryId,
      shortDescription: product.shortDescription,
      description: product.description,
      price: BigInt(product.price),
      unit: product.unit,
      stockQuantity: product.stockQuantity,
      origin: product.origin,
      specifications: product.specifications,
      thumbnailUrl: product.images[0] ?? null,
      isFeatured: product.isFeatured,
      status: "ACTIVE" as const,
    };

    if (existing) {
      await prisma.product.update({ where: { slug: product.slug }, data: productData });
      if (product.images.length > 0) {
        await prisma.productImage.deleteMany({ where: { productId: existing.id } });
        await prisma.productImage.createMany({
          data: product.images.map((url, index) => ({ productId: existing.id, imageUrl: url, sortOrder: index })),
        });
      }
    } else {
      await prisma.product.create({
        data: {
          ...productData,
          slug: product.slug,
          images: {
            create: product.images.map((url, index) => ({ imageUrl: url, sortOrder: index })),
          },
        },
      });
    }
  }
  console.log(`[seed] Sản phẩm: ${products.length} bản ghi (upsert) + ảnh.`);
}

async function seedSettings(): Promise<void> {
  const admin = await prisma.user.findFirst({
    where: { role: USER_ROLES.ADMIN },
    select: { id: true },
  });

  if (!admin) {
    console.warn(
      "[seed] Bỏ qua website_settings/payment_settings: chưa có tài khoản ADMIN. " +
        "Hãy chạy `npm run bootstrap:admin` rồi chạy lại seed.",
    );
    return;
  }

  for (const setting of websiteSettings) {
    await prisma.websiteSetting.upsert({
      where: { settingKey: setting.key },
      update: { settingValue: setting.value, updatedBy: admin.id },
      create: { settingKey: setting.key, settingValue: setting.value, updatedBy: admin.id },
    });
  }
  console.log(`[seed] website_settings: ${websiteSettings.length} bản ghi (upsert).`);

  const existingPayment = await prisma.paymentSetting.findFirst({ select: { id: true } });
  if (existingPayment) {
    await prisma.paymentSetting.update({
      where: { id: existingPayment.id },
      data: { ...paymentSetting, updatedBy: admin.id },
    });
  } else {
    await prisma.paymentSetting.create({ data: { ...paymentSetting, updatedBy: admin.id } });
  }
  console.log("[seed] payment_settings: 1 bản ghi (upsert).");
}

async function main(): Promise<void> {
  console.log("[seed] Bắt đầu seed dữ liệu mẫu (idempotent)...");
  await seedCatalog();
  await seedSettings();
  console.log("[seed] Hoàn tất. (Không seed ADMIN — ADMIN chỉ tạo qua bootstrap.)");
}

main()
  .catch((error) => {
    console.error("[seed] Lỗi khi seed dữ liệu:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

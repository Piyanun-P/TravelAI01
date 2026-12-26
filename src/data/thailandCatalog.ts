export interface VerifiedPlace {
  id: string;
  nameTh: string;
  nameEn: string;
  province: string;
  region: 'ภาคเหนือ' | 'ภาคใต้' | 'ภาคกลาง';
  vibeTags: string[];
  moodSummary: string;
  description: string;
  imageUrl: string;
  lat: number;
  lng: number;
  openHour: number; // 0-23
  closeHour: number; // 0-24
  openingHoursText: string;
  recommendedDurationMin: number;
  estCostSatang: number; // Integer satang (100 satang = 1 THB)
  costBasis: 'PER_PERSON' | 'PER_GROUP';
  costNote: string;
  bestSeason: string;
  sourceName: string;
  sourceUrl: string;
  verifiedAt: string;
}

export interface KnowledgeChunk {
  id: string;
  title: string;
  province: string;
  tags: string[];
  contentTh: string;
  sourceName: string;
  sourceUrl: string;
  verifiedAt: string;
}

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_thailand_mist_1798263550907.jpg';

export const VIBE_TAGS: string[] = [
  'ทะเลหมอก',
  'คาเฟ่สโลว์ไลฟ์',
  'ธรรมชาติเงียบสงบ',
  'ทะเลสีมรกต',
  'เมืองเก่าสถาปัตยกรรม',
  'ริมน้ำชมพระอาทิตย์ตก',
  'ภูเขานาขั้นบันได',
  'อาหารพื้นถิ่น',
  'ศิลปะและวัฒนธรรม',
  'ถ่ายรูปฟีลฟิล์ม',
];

export const PROVINCES: string[] = [
  'ทุกจังหวัด',
  'เชียงใหม่',
  'กระบี่',
  'กรุงเทพฯ',
  'น่าน',
  'ภูเก็ต',
];

export const VERIFIED_PLACES: VerifiedPlace[] = [
  {
    id: 'cnx-maekampong',
    nameTh: 'หมู่บ้านแม่กำปอง & คาเฟ่ริมลำธาร',
    nameEn: 'Mae Kampong Forest Slow-Bar',
    province: 'เชียงใหม่',
    region: 'ภาคเหนือ',
    vibeTags: ['คาเฟ่สโลว์ไลฟ์', 'ธรรมชาติเงียบสงบ', 'อาหารพื้นถิ่น', 'ถ่ายรูปฟีลฟิล์ม'],
    moodSummary: 'จิบกาแฟดริปริมน้ำตกท่ามกลางป่าเมี่ยงและอากาศเย็นตลอดปี',
    description:
      'หมู่บ้านกลางหุบเขาอายุกว่า 100 ปี รายล้อมด้วยลำธารใสและคาเฟ่บ้านไม้สัก เดินช้าๆ ฟังเสียงน้ำไหลและชิมกาแฟคั่วท้องถิ่นจากดอยเชียงใหม่',
    imageUrl: '/src/assets/images/dest_chiangmai_cafe_1798263550086.jpg',
    lat: 18.8656,
    lng: 99.3512,
    openHour: 7,
    closeHour: 17,
    openingHoursText: '07:00 – 17:00 น.',
    recommendedDurationMin: 180,
    estCostSatang: 35000,
    costBasis: 'PER_PERSON',
    costNote: 'ค่ากาแฟ อาหารพื้นเมือง และค่ารถสองแถวขึ้นจุดชมวิว (ประมาณการ)',
    bestSeason: 'ต.ค. – ก.พ. (อากาศเย็นสบาย)',
    sourceName: 'การท่องเที่ยวแห่งประเทศไทย (ททท.) เชียงใหม่',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-20',
  },
  {
    id: 'cnx-inthanon-kewmaepan',
    nameTh: 'ดอยอินทนนท์ & เส้นทางศึกษาธรรมชาติกิ่วแม่ปาน',
    nameEn: 'Doi Inthanon & Kew Mae Pan',
    province: 'เชียงใหม่',
    region: 'ภาคเหนือ',
    vibeTags: ['ทะเลหมอก', 'ธรรมชาติเงียบสงบ', 'ภูเขานาขั้นบันได'],
    moodSummary: 'ชมแสงแรกเหนือทะเลหมอกและป่าดิบเขาระดับยอดดอยสูงสุดของไทย',
    description:
      'เส้นทางเดินป่าสันเขาความยาว 3.2 กม. ผ่านป่าเมฆ มอสส์ และทุ่งหญ้ากึ่งอัลไพน์ พร้อมจุดชมทะเลหมอกยามเช้า ต้องใช้มัคคุเทศก์ท้องถิ่นนำทาง',
    imageUrl: '/src/assets/images/hero_thailand_mist_1798263550907.jpg',
    lat: 18.5567,
    lng: 98.4819,
    openHour: 6,
    closeHour: 16,
    openingHoursText: '06:00 – 16:00 น. (เปิด พ.ย. – พ.ค.)',
    recommendedDurationMin: 210,
    estCostSatang: 26000,
    costBasis: 'PER_PERSON',
    costNote: 'ค่าเข้าอุทยานคนไทย 60 บ. + แชร์ค่ามัคคุเทศก์ท้องถิ่น (ประมาณการ)',
    bestSeason: 'พ.ย. – ก.พ.',
    sourceName: 'กรมอุทยานแห่งชาติ สัตว์ป่า และพันธุ์พืช',
    sourceUrl: 'https://portal.dnp.go.th',
    verifiedAt: '2569-12-18',
  },
  {
    id: 'cnx-baankangwat',
    nameTh: 'โครงการบ้านข้างวัด เชียงใหม่',
    nameEn: 'Baan Kang Wat Artisan Village',
    province: 'เชียงใหม่',
    region: 'ภาคเหนือ',
    vibeTags: ['ศิลปะและวัฒนธรรม', 'คาเฟ่สโลว์ไลฟ์', 'ถ่ายรูปฟีลฟิล์ม'],
    moodSummary: 'คอมมูนิตี้งานคราฟต์ เซรามิก และร้านหนังสืออิสระเชิงดอยสุเทพ',
    description:
      'กลุ่มบ้านไม้กึ่งปูนสไตล์ล้านนาร่วมสมัย รวบรวมสตูดิโอเซรามิก เวิร์กชอปงานฝีมือ และร้านกาแฟอบอุ่น เหมาะกับช่วงสายถึงบ่ายแก่ๆ',
    imageUrl: '/src/assets/images/dest_chiangmai_cafe_1798263550086.jpg',
    lat: 18.7764,
    lng: 98.9482,
    openHour: 10,
    closeHour: 18,
    openingHoursText: '10:00 – 18:00 น. (ปิดวันจันทร์)',
    recommendedDurationMin: 120,
    estCostSatang: 30000,
    costBasis: 'PER_PERSON',
    costNote: 'เข้าชมฟรี · ประมาณการค่าเครื่องดื่มและเวิร์กชอปขนาดเล็ก',
    bestSeason: 'เที่ยวได้ตลอดปี',
    sourceName: 'ฐานข้อมูลท่องเที่ยวชุมชนเชียงใหม่',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-20',
  },
  {
    id: 'kbi-hong-lagoon',
    nameTh: 'เกาะห้อง & ลากูนมรกต กระบี่',
    nameEn: 'Koh Hong Emerald Lagoon',
    province: 'กระบี่',
    region: 'ภาคใต้',
    vibeTags: ['ทะเลสีมรกต', 'ธรรมชาติเงียบสงบ', 'ถ่ายรูปฟีลฟิล์ม'],
    moodSummary: 'ล่องเรือหางยาวเข้าโถงผาหินปูนน้ำใสสีมรกตที่เงียบสงบยามบ่าย',
    description:
      'อ่าวทะเลในที่โอบล้อมด้วยหน้าผาหินปูนสูงตระหง่าน น้ำตื้นใสเห็นพื้นทราย พร้อมจุดชมวิว 360 องศาบนยอดเกาะที่มองเห็นหมู่เกาะทะเลกระบี่',
    imageUrl: '/src/assets/images/dest_krabi_lagoon_1798263550266.jpg',
    lat: 8.0789,
    lng: 98.6787,
    openHour: 8,
    closeHour: 16,
    openingHoursText: '08:00 – 16:00 น. (ขึ้นกับระดับน้ำทะเล)',
    recommendedDurationMin: 240,
    estCostSatang: 250000,
    costBasis: 'PER_GROUP',
    costNote: 'เหมาเรือหางยาวครึ่งวันจากอ่าวนาง/คลองม่วง ไม่รวมค่าอุทยาน 60 บ./คน',
    bestSeason: 'พ.ย. – เม.ย. (คลื่นลมสงบ)',
    sourceName: 'อุทยานแห่งชาติธารโบกขรณี กระบี่',
    sourceUrl: 'https://portal.dnp.go.th',
    verifiedAt: '2569-12-19',
  },
  {
    id: 'kbi-khlong-root',
    nameTh: 'คลองหรูด (คลองน้ำใส) พายคายัคป่าพรุ',
    nameEn: 'Khlong Root Clear Water Canal',
    province: 'กระบี่',
    region: 'ภาคใต้',
    vibeTags: ['ธรรมชาติเงียบสงบ', 'ทะเลสีมรกต'],
    moodSummary: 'พายคายัคบนลำธารน้ำผุดใสราวกระจกกลางป่าเขียวชอุ่ม',
    description:
      'แหล่งน้ำผุดธรรมชาติจากภูเขาหินปูน น้ำเย็นใสตลอดเส้นทาง พายคายัคสบายๆ ระยะทางประมาณ 1.5 กม. ใช้เวลาชิลล์ๆ ไม่ต้องมีประสบการณ์',
    imageUrl: '/src/assets/images/dest_krabi_lagoon_1798263550266.jpg',
    lat: 8.1136,
    lng: 98.8172,
    openHour: 8,
    closeHour: 17,
    openingHoursText: '08:00 – 17:00 น.',
    recommendedDurationMin: 120,
    estCostSatang: 30000,
    costBasis: 'PER_PERSON',
    costNote: 'ค่าเช่าคายัคและค่าบำรุงพื้นที่โดยประมาณ',
    bestSeason: 'เที่ยวได้ตลอดปี (เช้าแดดไม่จัด)',
    sourceName: 'ททท. สำนักงานกระบี่',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-19',
  },
  {
    id: 'bkk-tha-tien-arun',
    nameTh: 'ย่านท่าเตียน & ระเบียงริมเจ้าพระยาชมวัดอรุณฯ',
    nameEn: 'Tha Tien Riverside Sunset Walk',
    province: 'กรุงเทพฯ',
    region: 'ภาคกลาง',
    vibeTags: ['ริมน้ำชมพระอาทิตย์ตก', 'เมืองเก่าสถาปัตยกรรม', 'อาหารพื้นถิ่น', 'ถ่ายรูปฟีลฟิล์ม'],
    moodSummary: 'เดินเล่นตึกแถวเก่าสมัยรัตนโกสินทร์และดูแสงทองสะท้อนพระปรางค์วัดอรุณฯ',
    description:
      'ย่านประวัติศาสตร์ริมแม่น้ำเจ้าพระยาที่รวมคาเฟ่ในตึกเก่า แกลเลอรีขนาดเล็ก และร้านอาหารไทยริมน้ำ เหมาะเดินช่วง 16:00 น. ยาวจนถึงแสงทไวไลท์',
    imageUrl: '/src/assets/images/dest_bangkok_oldtown_1798263552979.jpg',
    lat: 13.7458,
    lng: 100.4914,
    openHour: 10,
    closeHour: 21,
    openingHoursText: '10:00 – 21:00 น. (แนะนำ 16:30 – 19:00 น.)',
    recommendedDurationMin: 150,
    estCostSatang: 55000,
    costBasis: 'PER_PERSON',
    costNote: 'ประมาณการค่าเครื่องดื่มและอาหารเย็นริมน้ำ (ควรจองโต๊ะล่วงหน้า)',
    bestSeason: 'พ.ย. – ก.พ. (ท้องฟ้าโปร่งแสงเย็นสวย)',
    sourceName: 'การท่องเที่ยวแห่งประเทศไทย (ททท.) กรุงเทพฯ',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-22',
  },
  {
    id: 'bkk-talat-noi',
    nameTh: 'ชุมชนตลาดน้อย & เส้นทางงานศิลป์เจริญกรุง',
    nameEn: 'Talat Noi & Charoen Krung Creative District',
    province: 'กรุงเทพฯ',
    region: 'ภาคกลาง',
    vibeTags: ['เมืองเก่าสถาปัตยกรรม', 'ศิลปะและวัฒนธรรม', 'คาเฟ่สโลว์ไลฟ์', 'ถ่ายรูปฟีลฟิล์ม'],
    moodSummary: 'ซอกแซกตรอกประวัติศาสตร์จีนโบราณ คาเฟ่โรงกลึงเก่า และสตรีทอาร์ตริมน้ำ',
    description:
      'ชุมชนเก่าริมเจ้าพระยาใกล้สถานี MRT หัวลำโพง มีศาลเจ้าโจวซือกง บ้านโซวเฮงไถ่ และคาเฟ่รีโนเวทจากอาคารพาณิชย์อายุร้อยปี',
    imageUrl: '/src/assets/images/dest_bangkok_oldtown_1798263552979.jpg',
    lat: 13.7336,
    lng: 100.5131,
    openHour: 9,
    closeHour: 18,
    openingHoursText: '09:00 – 18:00 น.',
    recommendedDurationMin: 150,
    estCostSatang: 32000,
    costBasis: 'PER_PERSON',
    costNote: 'ค่ากาแฟ ขนมท้องถิ่น และค่าเข้าชมบ้านโบราณ (ประมาณการ)',
    bestSeason: 'เที่ยวได้ตลอดปี',
    sourceName: 'สำนักงานส่งเสริมเศรษฐกิจสร้างสรรค์ (CEA)',
    sourceUrl: 'https://www.cea.or.th',
    verifiedAt: '2569-12-21',
  },
  {
    id: 'nan-sapan-pua',
    nameTh: 'หมู่บ้านสะปัน & หุบเขานาขั้นบันได ปัว',
    nameEn: 'Sapan & Pua Misty Rice Valley',
    province: 'น่าน',
    region: 'ภาคเหนือ',
    vibeTags: ['ภูเขานาขั้นบันได', 'ทะเลหมอก', 'ธรรมชาติเงียบสงบ', 'คาเฟ่สโลว์ไลฟ์'],
    moodSummary: 'ตื่นรับไอหมอกกลางหุบเขาสีเขียวและสายน้ำว้าในจังหวะเนิบช้า',
    description:
      'หุบเขาเงียบสงบในอำเภอบ่อเกลือและปัว รายล้อมด้วยนาขั้นบันได ถนนลอยฟ้าหมายเลข 1256 และร้านกาแฟไม้ที่เปิดมุมมองภูเขากว้างสุดสายตา',
    imageUrl: '/src/assets/images/dest_nan_valley_1798263553451.jpg',
    lat: 19.1932,
    lng: 101.1965,
    openHour: 6,
    closeHour: 18,
    openingHoursText: '06:00 – 18:00 น. (จุดชมวิวเปิดตลอดวัน)',
    recommendedDurationMin: 240,
    estCostSatang: 45000,
    costBasis: 'PER_PERSON',
    costNote: 'ประมาณการค่าอาหารพื้นเมือง กาแฟ และค่าบำรุงจุดชมวิวชุมชน',
    bestSeason: 'ส.ค. – พ.ย. (นาเขียว) · ธ.ค. – ม.ค. (หมอกหนาว)',
    sourceName: 'ททท. สำนักงานน่าน',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-20',
  },
  {
    id: 'nan-phumin-temple',
    nameTh: 'วัดภูมินทร์ & ถนนคนเดินกาดข่วงเมืองน่าน',
    nameEn: 'Wat Phumin & Nan Old City Heritage',
    province: 'น่าน',
    region: 'ภาคเหนือ',
    vibeTags: ['ศิลปะและวัฒนธรรม', 'เมืองเก่าสถาปัตยกรรม', 'อาหารพื้นถิ่น'],
    moodSummary: 'ชมจิตรกรรมฝาผนังปู่ม่านย่าม่านและเดินชิมขันโตกพื้นเมืองยามเย็น',
    description:
      'ศูนย์กลางเมืองเก่าน่านที่มีอุโบสถจัตุรมุขทรงเอกลักษณ์ ใกล้พิพิธภัณฑสถานแห่งชาติน่านและซุ้มลีลาวดี สามารถเดินเที่ยวเชื่อมกันได้สะดวก',
    imageUrl: '/src/assets/images/dest_nan_valley_1798263553451.jpg',
    lat: 18.7747,
    lng: 100.7717,
    openHour: 8,
    closeHour: 20,
    openingHoursText: 'วัด 06:00 – 18:00 น. · กาดข่วง ศ.–อา. 17:00 – 21:00 น.',
    recommendedDurationMin: 120,
    estCostSatang: 20000,
    costBasis: 'PER_PERSON',
    costNote: 'เข้าชมวัดฟรี · ประมาณการค่าอาหารเย็นกาดข่วงเมืองน่าน',
    bestSeason: 'เที่ยวได้ตลอดปี',
    sourceName: 'ททท. สำนักงานน่าน',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-20',
  },
  {
    id: 'hkt-oldtown-thalang',
    nameTh: 'ย่านเมืองเก่าภูเก็ต ถนนถลาง & ซอยรมณีย์',
    nameEn: 'Phuket Old Town Sino-Portuguese Quarter',
    province: 'ภูเก็ต',
    region: 'ภาคใต้',
    vibeTags: ['เมืองเก่าสถาปัตยกรรม', 'คาเฟ่สโลว์ไลฟ์', 'อาหารพื้นถิ่น', 'ถ่ายรูปฟีลฟิล์ม'],
    moodSummary: 'สถาปัตยกรรมชิโน-ยูโรเปียนสีพาสเทล อาหารเปอรานากัน และโรงน้ำชาคลาสสิก',
    description:
      'ถนนประวัติศาสตร์ใจกลางเมืองภูเก็ต เต็มไปด้วยตึกแถวโค้งอาเขต (หง่อคาขี่) ร้านโอ้เอ๋ว หมี่ฮกเกี้ยน และคาเฟ่สเปเชียลตี้ในบ้านเก่าอายุร้อยปี',
    imageUrl: '/src/assets/images/dest_phuket_oldtown_1798263552960.jpg',
    lat: 7.8848,
    lng: 98.3887,
    openHour: 9,
    closeHour: 21,
    openingHoursText: '09:00 – 21:00 น. (ถนนคนเดินหลาดใหญ่ ทุกวันอาทิตย์)',
    recommendedDurationMin: 180,
    estCostSatang: 42000,
    costBasis: 'PER_PERSON',
    costNote: 'ประมาณการค่าอาหารท้องถิ่นภูเก็ต (ติ่มซำ/หมี่ฮกเกี้ยน) และคาเฟ่',
    bestSeason: 'พ.ย. – เม.ย.',
    sourceName: 'ททท. สำนักงานภูเก็ต',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-21',
  },
  {
    id: 'hkt-promthep-yanui',
    nameTh: 'หาดยะนุ้ย & จุดชมวิวกังหันลม ภูเก็ต',
    nameEn: 'Ya Nui Cove & Windmill Viewpoint',
    province: 'ภูเก็ต',
    region: 'ภาคใต้',
    vibeTags: ['ทะเลสีมรกต', 'ริมน้ำชมพระอาทิตย์ตก', 'ธรรมชาติเงียบสงบ'],
    moodSummary: 'อ่าวเล็กน้ำใสเงียบสงบและมุมชมพระอาทิตย์ตกเหนือทะเลอันดามัน',
    description:
      'อ่าวกะทัดรัดทางตอนใต้ของเกาะภูเก็ตที่คนไม่พลุกพล่านเท่าหาดใหญ่ เหมาะพายคายัคช่วงบ่ายแล้วขับรถขึ้นจุดชมวิวกังหันลมรอดูพระอาทิตย์ตก',
    imageUrl: '/src/assets/images/dest_krabi_lagoon_1798263550266.jpg',
    lat: 7.7704,
    lng: 98.3065,
    openHour: 7,
    closeHour: 19,
    openingHoursText: '07:00 – 19:00 น.',
    recommendedDurationMin: 150,
    estCostSatang: 25000,
    costBasis: 'PER_PERSON',
    costNote: 'เข้าชมฟรี · ประมาณการค่าเช่าคายัคและเครื่องดื่มริมหาด',
    bestSeason: 'พ.ย. – เม.ย.',
    sourceName: 'ททท. สำนักงานภูเก็ต',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-21',
  },
];

export const KNOWLEDGE_BASE: KnowledgeChunk[] = [
  {
    id: 'kb-cnx-season',
    title: 'ช่วงเวลาน่าเที่ยวเชียงใหม่ แม่กำปอง และดอยอินทนนท์',
    province: 'เชียงใหม่',
    tags: ['เชียงใหม่', 'แม่กำปอง', 'ดอยอินทนนท์', 'กิ่วแม่ปาน', 'ฤดูกาล', 'ทะเลหมอก'],
    contentTh:
      'เส้นทางศึกษาธรรมชาติกิ่วแม่ปานบนดอยอินทนนท์เปิดให้บริการเฉพาะช่วง 1 พฤศจิกายน – 31 พฤษภาคม ของทุกปี (ปิดฟื้นฟูธรรมชาติ มิ.ย.–ต.ค.) ค่าเข้าอุทยานสำหรับคนไทย 60 บาท/คน และมีค่ามัคคุเทศก์ท้องถิ่นนำทางกลุ่มละ 200 บาท (1 กลุ่มไม่เกิน 10 คน) ส่วนหมู่บ้านแม่กำปองเที่ยวได้ตลอดปี อากาศเย็นสบายที่สุดช่วง ต.ค.–ก.พ. แนะนำเดินทางออกจากตัวเมืองก่อน 08:30 น. เพื่อลดความแออัดของที่จอดรถ',
    sourceName: 'กรมอุทยานแห่งชาติฯ และ ททท. เชียงใหม่',
    sourceUrl: 'https://portal.dnp.go.th',
    verifiedAt: '2569-12-18',
  },
  {
    id: 'kb-kbi-boats',
    title: 'การเดินทางและงบประมาณเรือหางยาวเกาะห้อง กระบี่',
    province: 'กระบี่',
    tags: ['กระบี่', 'เกาะห้อง', 'ทะเลสีมรกต', 'เรือหางยาว', 'งบประมาณ', 'คลองหรูด'],
    contentTh:
      'การเหมาเรือหางยาวจากหาดอ่าวนางหรือคลองม่วงไปเกาะห้อง (ครึ่งวัน–เต็มวัน) มีราคาประมาณการ 2,500 – 3,000 บาทต่อลำ (นั่งได้สูงสุด 6 คน) ยังไม่รวมค่าธรรมเนียมเข้าอุทยานแห่งชาติธารโบกขรณีสำหรับคนไทย 60 บาท/คน ช่วงเวลาที่น้ำใสและคลื่นลมสงบที่สุดคือพฤศจิกายนถึงเมษายน และควรตรวจสอบเวลาน้ำขึ้น-น้ำลงก่อนเข้าห้องลากูนมรกต',
    sourceName: 'อุทยานแห่งชาติธารโบกขรณี และ ททท. กระบี่',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-19',
  },
  {
    id: 'kb-nan-routes',
    title: 'การวางแผนเส้นทางเมืองน่าน – ปัว – สะปัน',
    province: 'น่าน',
    tags: ['น่าน', 'สะปัน', 'ปัว', 'นาขั้นบันได', 'เส้นทาง', 'วัดภูมินทร์'],
    contentTh:
      'ระยะทางจากตัวเมืองน่าน (วัดภูมินทร์) ไปอำเภอปัวประมาณ 60 กม. ใช้เวลาขับรถราว 1 ชั่วโมง และจากปัวขึ้นหมู่บ้านสะปันผ่านถนนลอยฟ้า 1256 ใช้เวลาอีก 1.2 – 1.5 ชั่วโมง เนื่องจากเป็นเส้นทางภูเขาโค้งเยอะ แนะนำวางแผนเที่ยวโซนเมืองเก่าน่านแยกจากวันขึ้นสะปันเพื่อไม่ให้ขับรถเหนื่อยเกินไป ช่วงนาขั้นบันไดเขียวสวยที่สุดคือเดือนสิงหาคมถึงตุลาคม ส่วนหมอกหนาวเด่นชัดช่วงธันวาคมถึงมกราคม',
    sourceName: 'ททท. สำนักงานน่าน',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-20',
  },
  {
    id: 'kb-bkk-oldtown',
    title: 'การเที่ยวโซนเมืองเก่ากรุงเทพฯ ท่าเตียน และตลาดน้อย',
    province: 'กรุงเทพฯ',
    tags: ['กรุงเทพฯ', 'ท่าเตียน', 'วัดอรุณ', 'ตลาดน้อย', 'ริมน้ำชมพระอาทิตย์ตก', 'MRT'],
    contentTh:
      'สามารถเที่ยวเชื่อมกันในวันเดียวได้สะดวกโดยใช้รถไฟฟ้า MRT ลงสถานีหัวลำโพงเพื่อเดินชุมชนตลาดน้อยในช่วงสายถึงบ่าย แล้วนั่งเรือด่วนเจ้าพระยาหรือ MRT ต่อไปสถานีสนามไชยเพื่อเดินย่านท่าเตียนช่วง 16:30 น. ร้านอาหารริมน้ำฝั่งท่าเตียนที่มีวิวพระปรางค์วัดอรุณฯ มักเต็มช่วงพระอาทิตย์ตก ควรสำรองที่นั่งล่วงหน้า 1–2 สัปดาห์ งบประมาณอาหารและคาเฟ่เฉลี่ย 350–650 บาทต่อคน',
    sourceName: 'ททท. กรุงเทพฯ และ CEA',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-22',
  },
  {
    id: 'kb-hkt-oldtown',
    title: 'เดินเที่ยวเมืองเก่าภูเก็ตและหาดฝั่งใต้',
    province: 'ภูเก็ต',
    tags: ['ภูเก็ต', 'เมืองเก่าภูเก็ต', 'ถนนถลาง', 'หาดยะนุ้ย', 'อาหารพื้นถิ่น'],
    contentTh:
      'ย่านเมืองเก่าภูเก็ต (ถนนถลาง–ซอยรมณีย์) เหมาะเดินถ่ายรูปช่วงเช้า 08:30–10:30 น. แสงนุ่มและรถยังไม่หนาแน่น หากตรงกับวันอาทิตย์จะมีถนนคนเดินหลาดใหญ่เวลา 16:00–22:00 น. ส่วนการเดินทางจากตัวเมืองภูเก็ตลงไปหาดยะนุ้ยและจุดชมวิวกังหันลมทางตอนใต้ใช้เวลาขับรถประมาณ 35–45 นาที (ระยะทางราว 18 กม.)',
    sourceName: 'ททท. สำนักงานภูเก็ต',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-21',
  },
  {
    id: 'kb-budget-policy',
    title: 'แนวทางการคำนวณงบประมาณและข้อจำกัดของระบบ เที่ยวตามฟีล',
    province: 'ทุกจังหวัด',
    tags: ['งบประมาณ', 'สตางค์', 'จอง', 'ชำระเงิน', 'อนุมัติแผน', 'ข้อจำกัด'],
    contentTh:
      'ระบบ เที่ยวตามฟีล คำนวณค่าใช้จ่ายทุกตัวด้วยจำนวนเต็มสตางค์เพื่อป้องกันความคลาดเคลื่อนของทศนิยม และไม่อนุมัติแผนที่ยอดรวมเกินงบประมาณที่ผู้ใช้ตั้งไว้ ทั้งนี้ระบบไม่ใช่แพลตฟอร์มจองหรือชำระเงิน ราคาทุกตัวที่แสดงเป็นค่าประมาณการอ้างอิง ผู้เดินทางควรตรวจสอบราคาจริง เวลาเปิด-ปิด และเงื่อนไขล่าสุดก่อนออกเดินทางเสมอ',
    sourceName: 'ทีมพัฒนา เที่ยวตามฟีล',
    sourceUrl: 'https://thai.tourismthailand.org',
    verifiedAt: '2569-12-26',
  },
];

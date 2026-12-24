/* =====================================================================
 * FILE CẤU HÌNH - phần lớn chỉnh sửa nội dung nằm ở đây.
 * ===================================================================== */

/**
 * ẢNH NHÂN VIÊN trong khối trái tim.
 * 1. Thả ảnh vào thư mục public/ (không tạo thư mục con).
 * 2. Điền đúng tên file vào đây, phân biệt chữ hoa/thường.
 * Ví dụ: ['nhan-vien-01.jpg', 'nhan-vien-02.jpg']
 * Tối đa 21 ảnh hiện trên máy tính, 16 ảnh trên điện thoại.
 * Tên file không tồn tại sẽ tự được bỏ qua, không gây lỗi 404.
 */
export const STAFF_PHOTOS: string[] = [];

export const COMPANIES = [
  { id: 'phuc-thien', name: 'Phúc Thiện Pharma', logo: 'phuc-thien.png', width: 1891, height: 780, color: '#07A54B' },
  { id: 'phuc-thinh', name: 'Phúc Thịnh Vaccine', logo: 'phuc-thinh.png', width: 2010, height: 740, color: '#1296D6' },
  { id: '3dtv', name: '3D Tech Vision', logo: '3dtv.png', width: 332, height: 412, color: '#CE5C30' },
] as const;

export type CompanyId = (typeof COMPANIES)[number]['id'];

export const getCompany = (id: string) => COMPANIES.find((c) => c.id === id);

export const SITE = {
  title: 'Giáng Sinh Kết Nối',
  tagline: 'Gửi một lời chúc, trao thêm niềm vui.',
  description: 'Không gian gửi ảnh và lời chúc Giáng sinh của Phúc Thiện Pharma, Phúc Thịnh Vaccine và 3D Tech Vision.',
  heartTitle: 'Ba công ty, một mùa Giáng sinh',
  heartText: 'Cảm ơn bạn đã cùng nhau đi qua một năm thật đẹp.',
} as const;

/** Thời gian mỗi lời chúc hiện trên TV (mili giây). */
export const TV_SLIDE_MS = 9000;

/** 20 lời chúc ngẫu nhiên. */
export const RANDOM_WISHES: string[] = [
  'Chúc bạn một mùa Giáng sinh ấm áp, có người để kể chuyện và có món ngon để chia nhau.',
  'Cảm ơn bạn vì những nỗ lực thầm lặng trong năm qua. Chúc bạn những ngày nghỉ thật nhẹ lòng.',
  'Mong rằng mọi điều bạn đang kiên nhẫn chờ đợi sẽ sớm gõ cửa. Giáng sinh an lành!',
  'Chúc bạn và gia đình luôn khỏe mạnh, bữa cơm nào cũng đủ mặt và rộn tiếng cười.',
  'Một năm bận rộn sắp khép lại. Chúc bạn có thời gian nghỉ ngơi và làm điều mình thích.',
  'Chúc bạn giữ mãi nụ cười của mình, vì nó làm cả văn phòng vui hơn mỗi ngày.',
  'Giáng sinh này, chúc bạn nhận được món quà quý nhất: sự bình yên trong lòng.',
  'Chúc những kế hoạch còn dang dở của bạn sẽ có một khởi đầu thật đẹp trong năm mới.',
  'Cảm ơn bạn đã luôn sẵn lòng giúp đỡ mọi người. Chúc điều tốt lành quay về với bạn.',
  'Chúc bạn một đêm Giáng sinh thật vui, một giấc ngủ thật ngon và một sáng mai tràn đầy năng lượng.',
  'Dù trời có se lạnh, mong bạn luôn thấy ấm vì có đồng nghiệp và gia đình bên cạnh.',
  'Chúc bạn thêm tự tin với những điều mình đã làm được. Bạn đã đi một chặng đường đáng tự hào.',
  'Mong năm mới mang đến cho bạn những cơ hội tốt và những người đồng hành tuyệt vời.',
  'Chúc mọi vất vả của năm cũ khép lại nhẹ nhàng, nhường chỗ cho thật nhiều tin vui.',
  'Giáng sinh vui vẻ! Chúc bạn luôn tìm thấy niềm vui trong những điều nhỏ bé mỗi ngày.',
  'Chúc bạn sức khỏe dồi dào, tinh thần sảng khoái và một trái tim luôn rộng mở.',
  'Cảm ơn vì chúng ta đã là đồng đội của nhau. Chúc bạn một mùa lễ hội trọn vẹn yêu thương.',
  'Chúc ngôi nhà của bạn đêm nay sáng đèn, thơm mùi bánh và đầy ắp chuyện vui.',
  'Mong bạn luôn được lắng nghe, được trân trọng và được là chính mình. Giáng sinh ấm áp nhé!',
  'Chúc bạn khép lại năm nay bằng lòng biết ơn và mở ra năm mới bằng thật nhiều hy vọng.',
];

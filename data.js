/* Nội dung bài học tiếng Khmer cho bệnh viện.
   Cấu trúc một bài :
   {id, st (0-3 giai đoạn), lv ("Pre-A1"|"A1"|"A2"|"B1"), t (tên), goal, parts:[...]}
   part.kind:
     "dialog":  {lines:[[người nói "BS"|"BN"|"YT"|"NN", khmer (dấu | ngăn từ), latin, nghĩa]]}
     "vocab":   {items:[[khmer, latin, phiên âm kiểu Việt, nghĩa]]}
     "grammar": {points:[{t, d, ex:[[khmer, latin, nghĩa]]}], ex:[["o", "từ|từ|từ", nghĩa] | ["f", "câu có ＿", [lựa chọn], chỉ số đúng, nghĩa]]}
     "letters": bảng phụ âm; "vowels": bảng nguyên âm; "digits": chữ số; "note": {d:[đoạn văn]}
*/
const CONS = [
 ["ក","kâ","co","A"],["ខ","khâ","kho","A"],["គ","kô","cô","O"],["ឃ","khô","khô","O"],["ង","ngô","ngô","O"],
 ["ច","châ","cho","A"],["ឆ","chhâ","chho","A"],["ជ","chô","chô","O"],["ឈ","chhô","chhô","O"],["ញ","nhô","nhô","O"],
 ["ដ","dâ","đo","A"],["ឋ","thâ","tho","A"],["ឌ","dô","đô","O"],["ឍ","thô","thô","O"],["ណ","nâ","no","A"],
 ["ត","tâ","to","A"],["ថ","thâ","tho","A"],["ទ","tô","tô","O"],["ធ","thô","thô","O"],["ន","nô","nô","O"],
 ["ប","bâ","bo","A"],["ផ","phâ","pho","A"],["ព","pô","pô","O"],["ភ","phô","phô","O"],["ម","mô","mô","O"],
 ["យ","yô","dô","O"],["រ","rô","rô","O"],["ល","lô","lô","O"],["វ","vô","vô","O"],
 ["ស","sâ","xo","A"],["ហ","hâ","ho","A"],["ឡ","lâ","lo","A"],["អ","â","o","A"]
];
/* dấu nguyên âm, đọc nhóm A, đọc nhóm O, kiểu Việt A, kiểu Việt O */
const VOW = [
 ["ា","aa","ea","a","ia"],["ិ","e","i","ê","i"],["ី","ei","ii","ây","i"],["ឹ","ə","ʉ","ơ","ư"],
 ["ឺ","əʉ","ʉʉ","ơư","ư"],["ុ","o","u","ô","u"],["ូ","ou","uu","âu","u"],["ួ","uo","uo","ua","ua"],
 ["ើ","aə","əə","ơ","ơ"],["ៀ","ie","ie","ia","ia"],["េ","ei","e","ê","ê"],["ែ","ae","ɛɛ","e","e"],
 ["ៃ","ai","ey","ai","ây"],["ោ","ao","oo","ao","ô"],["ៅ","au","ou","au","âu"],["ុំ","om","um","ôm","um"],["ាំ","am","oam","am","oam"]
];
const DIGITS = ["០","១","២","៣","៤","៥","៦","៧","៨","៩"];
const SPK = {BS:"Bác sĩ",BN:"Bệnh nhân",YT:"Điều dưỡng",NN:"Người nhà"};
const STAGES = [
 {n:"Giai đoạn 0 · Pre-A1",t:"Chữ viết và phát âm",w:"Tuần 1–3"},
 {n:"Giai đoạn 1 · A1",t:"Giao tiếp nền tảng ở bệnh viện",w:"Tuần 4–10"},
 {n:"Giai đoạn 2 · A2",t:"Hỏi bệnh và chăm sóc",w:"Tuần 11–20"},
 {n:"Giai đoạn 3 · B1",t:"Giải thích và tư vấn",w:"Tuần 21–32"}
];
const CUR = [
 {id:"l01",st:0,lv:"Pre-A1",t:"Phụ âm và hai nhóm âm A/O"},
 {id:"l02",st:0,lv:"Pre-A1",t:"Nguyên âm và cách ghép vần"},
 {id:"l03",st:0,lv:"Pre-A1",t:"Số đếm, số phòng, số giường"},
 {id:"l04",st:0,lv:"Pre-A1",t:"Chân phụ âm, dấu và đọc từ y tế"},
 {id:"l05",st:1,lv:"A1",t:"Chào hỏi và giới thiệu ở khoa"},
 {id:"l06",st:1,lv:"A1",t:"Tiếp nhận: tên, tuổi, nơi ở"},
 {id:"l07",st:1,lv:"A1",t:"Đau ở đâu? Các bộ phận cơ thể"},
 {id:"l08",st:1,lv:"A1",t:"Triệu chứng thường gặp và thời gian"},
 {id:"l09",st:1,lv:"A1",t:"Khám bệnh: lời mời và yêu cầu"},
 {id:"l10",st:1,lv:"A1",t:"Dặn uống thuốc"},
 {id:"l11",st:1,lv:"A1",t:"Giờ giấc, ngày tháng, hẹn tái khám"},
 {id:"l12",st:1,lv:"A1",t:"Người nhà và cách xưng hô"},
 {id:"l13",st:2,lv:"A2",t:"Hỏi bệnh sử theo trình tự"},
 {id:"l14",st:2,lv:"A2",t:"Tiền sử bệnh, thuốc đang dùng, dị ứng"},
 {id:"l15",st:2,lv:"A2",t:"Mức độ và tính chất cơn đau"},
 {id:"l16",st:2,lv:"A2",t:"Ăn uống, giấc ngủ, đi tiêu tiểu"},
 {id:"l17",st:2,lv:"A2",t:"Xét nghiệm, lấy máu, chụp X-quang"},
 {id:"l18",st:2,lv:"A2",t:"Đọc toa thuốc, nhãn thuốc, biển báo"},
 {id:"l19",st:2,lv:"A2",t:"Chăm sóc ở phòng bệnh"},
 {id:"l20",st:2,lv:"A2",t:"Gọi điện và báo tin cho người nhà"},
 {id:"l21",st:3,lv:"B1",t:"Giải thích thủ thuật: truyền dịch, đặt sonde"},
 {id:"l22",st:3,lv:"B1",t:"Giải thích lợi ích, nguy cơ và xin đồng ý"},
 {id:"l23",st:3,lv:"B1",t:"Giải thích chẩn đoán đơn giản"},
 {id:"l24",st:3,lv:"B1",t:"Trấn an bệnh nhân và người nhà lo lắng"},
 {id:"l25",st:3,lv:"B1",t:"Tình huống cấp cứu"},
 {id:"l26",st:3,lv:"B1",t:"Bệnh mạn tính: tăng huyết áp, đái tháo đường"},
 {id:"l27",st:3,lv:"B1",t:"Hướng dẫn xuất viện và tái khám"},
 {id:"l28",st:3,lv:"B1",t:"Ôn tập tổng hợp và đánh giá B1"}
];

const LESSONS = [
{id:"l01",st:0,lv:"Pre-A1",t:"Phụ âm và hai nhóm âm A/O",goal:"Nhận mặt 33 phụ âm và biết mỗi phụ âm thuộc nhóm A hay nhóm O.",parts:[
 {kind:"letters",title:"33 phụ âm",d:"Mỗi phụ âm Khmer đã mang sẵn một nguyên âm. Nhóm A đọc với âm 'â' (gần 'o' trong 'co'), nhóm O đọc với âm 'ô' (gần 'ô' trong 'cô'). Chạm vào chữ để nghe và tập viết."},
 {kind:"note",title:"Vì sao phải nhớ nhóm A/O",d:[
  "Cùng một dấu nguyên âm nhưng đặt sau phụ âm nhóm A hay nhóm O thì đọc khác nhau. Ví dụ ក + ា đọc 'kaa', còn គ + ា đọc 'kea'.",
  "Mẹo nhớ: phần lớn phụ âm nhóm O là cặp 'trầm' của một phụ âm nhóm A đứng ngay trước nó trong bảng: ក (A) – គ (O), ច (A) – ជ (O), ត (A) – ទ (O), ប (A) – ព (O).",
  "Các phụ âm mũi và phụ âm lướt như ង ញ ន ម យ រ ល វ đều thuộc nhóm O. Riêng ណ, ឡ thuộc nhóm A."],
  ex:[]}
]},
{id:"l02",st:0,lv:"Pre-A1",t:"Nguyên âm và cách ghép vần",goal:"Đọc được phụ âm + nguyên âm, hiểu vì sao cùng một dấu lại có hai cách đọc.",parts:[
 {kind:"vowels",title:"Bảng nguyên âm phụ thuộc",d:"Dấu nguyên âm luôn đi kèm phụ âm. Cột A là cách đọc khi đi với phụ âm nhóm A, cột O khi đi với phụ âm nhóm O. Phiên âm chỉ là gần đúng, hãy nghe để chỉnh."},
 {kind:"grammar",title:"Quy tắc đọc và viết",points:[
  {t:"Nguyên âm có thể đứng trước, sau, trên hoặc dưới phụ âm",d:"Dù đứng bên trái như េ, ែ, ៃ, khi đọc và khi gõ máy vẫn luôn là phụ âm trước, nguyên âm sau.",ex:[["ពេ","pe","(ព + េ)"],["ដៃ","dai","tay (ដ + ៃ)"]]},
  {t:"Chân phụ âm ្",d:"Phụ âm thứ hai viết nhỏ bên dưới phụ âm đầu, đọc liền thành cụm phụ âm. Khi gõ máy: phụ âm đầu, phím ្ rồi phụ âm thứ hai.",ex:[["ក្បាល","kbal","đầu (ក + ្ប + ា + ល)"],["ថ្នាំ","thnam","thuốc (ថ + ្ន + ាំ)"]]},
  {t:"Dấu ់ làm nguyên âm ngắn lại",d:"Dấu nhỏ trên chữ cuối (bantoc) làm vần đọc ngắn và gọn.",ex:[["មាត់","moat","miệng"]]}
 ],ex:[]},
 {kind:"vocab",title:"Từ y tế để tập đánh vần",items:[
  ["មាត់","moat","moát","miệng (ម nhóm O + ា)"],
  ["ដៃ","dai","đai","tay (ដ nhóm A + ៃ)"],
  ["ពោះ","puah","púa","bụng (ព nhóm O + ោះ)"],
  ["ជើង","cheung","chơng","chân (ជ nhóm O + ើ)"],
  ["ឈាម","chheam","xiêm","máu (ឈ nhóm O + ា)"],
  ["ទឹក","tʉk","tức","nước (ទ nhóm O + ឹ)"],
  ["ពេទ្យ","peth","pết","bác sĩ, ngành y (ព + េ)"],
  ["ឈឺ","chhʉ","xư","đau, ốm (ឈ + ឺ)"],
  ["ថ្នាំ","thnam","thơ-năm","thuốc (ថ + ្ន + ាំ)"],
  ["ក្បាល","kbal","cơ-ban","đầu (ក + ្ប + ា)"],
  ["ភ្នែក","phnaek","phơ-nek","mắt (ភ + ្ន + ែ)"]
 ]}
]},
{id:"l03",st:0,lv:"Pre-A1",t:"Số đếm, số phòng, số giường",goal:"Đếm từ 1 đến 100, đọc chữ số Khmer, nói số phòng, số giường và tuổi.",parts:[
 {kind:"digits",title:"Chữ số Khmer",d:"Chữ số Khmer dùng trên toa thuốc, biển phòng và giấy tờ. Cách ghép số giống tiếng Việt: hàng chục rồi hàng đơn vị."},
 {kind:"vocab",title:"Số đếm và từ đi kèm",items:[
  ["មួយ","muoy","muôi","1 (១)"],["ពីរ","pii","pi","2 (២)"],["បី","bei","bây","3 (៣)"],["បួន","buon","buôn","4 (៤)"],
  ["ប្រាំ","pram","prăm","5 (៥)"],["ប្រាំមួយ","pram muoy","prăm muôi","6 (៦)"],["ប្រាំពីរ","pram pii","prăm pi","7 (៧)"],
  ["ប្រាំបី","pram bei","prăm bây","8 (៨)"],["ប្រាំបួន","pram buon","prăm buôn","9 (៩)"],["ដប់","dap","đốp","10 (១០)"],
  ["ម្ភៃ","mphei","mơ-phây","20 (២០)"],["សាមសិប","saamseb","xam-xấp","30 (៣០)"],["សែសិប","saeseb","xe-xấp","40 (៤០)"],
  ["ហាសិប","haaseb","ha-xấp","50 (៥០)"],["ហុកសិប","hokseb","hốc-xấp","60 (៦០)"],["ចិតសិប","chetseb","chết-xấp","70 (៧០)"],
  ["ប៉ែតសិប","paetseb","pét-xấp","80 (៨០)"],["កៅសិប","kauseb","cau-xấp","90 (៩០)"],["មួយរយ","muoy roy","muôi roi","100 (១០០)"],
  ["លេខ","lekh","lêk","số (số mấy)"],["បន្ទប់","bantup","bon-túp","phòng"],["គ្រែ","kre","cre","giường"],
  ["អ្នកជំងឺ","neak chumngʉ","nếc chum-ngư","bệnh nhân"],["គាត់","koat","coát","ông/bà ấy (lịch sự)"]
 ]},
 {kind:"dialog",title:"Giao ban: phòng nào, giường nào?",lines:[
  ["YT","អ្នកជំងឺ|នៅ|បន្ទប់|លេខ|ប៉ុន្មាន?","neak chumngʉ nov bantup lekh ponman?","Bệnh nhân ở phòng số mấy?"],
  ["BS","បន្ទប់|លេខ|ប្រាំ គ្រែ|លេខ|ពីរ។","bantup lekh pram, kre lekh pii.","Phòng số 5, giường số 2."],
  ["YT","គាត់|អាយុ|ប៉ុន្មាន?","koat ayu ponman?","Ông/bà ấy bao nhiêu tuổi?"],
  ["BS","ហុកសិប|បី|ឆ្នាំ។","hokseb bei chhnam.","63 tuổi."]
 ]},
 {kind:"grammar",title:"Ghép số",points:[
  {t:"Số 6–9 = ប្រាំ (5) + 1–4",d:"Giống như nói 'năm-một' cho số 6.",ex:[["ប្រាំពីរ","pram pii","7"]]},
  {t:"Hàng chục + hàng đơn vị",d:"Nói hàng chục trước rồi đến đơn vị, không cần từ nối.",ex:[["ម្ភៃប្រាំ","mphei pram","25"],["ហុកសិបបី","hokseb bei","63"]]},
  {t:"លេខ + số = số mấy",d:"Dùng cho phòng, giường, số thứ tự.",ex:[["គ្រែលេខបី","kre lekh bei","giường số 3"]]}
 ],ex:[["o","បន្ទប់|លេខ|ប្រាំ","Phòng số 5"],["o","គ្រែ|លេខ|ពីរ","Giường số 2"],["f","អាយុ ＿ ឆ្នាំ?",["ប៉ុន្មាន","អ្វី","ឯណា"],0,"Bao nhiêu tuổi?"]]}
]},
{id:"l05",st:1,lv:"A1",t:"Chào hỏi và giới thiệu ở khoa",goal:"Chào bệnh nhân lịch sự, tự giới thiệu, hỏi thăm sức khỏe và xin chờ.",parts:[
 {kind:"dialog",title:"Gặp bệnh nhân lần đầu",lines:[
  ["BS","ជម្រាបសួរ អ៊ំ។","chumreap suor om.","Chào bác."],
  ["BN","ជម្រាបសួរ|លោក|គ្រូពេទ្យ។","chumreap suor lok kru peth.","Chào bác sĩ."],
  ["BS","ខ្ញុំ|ឈ្មោះ|ដារ៉ា។ ខ្ញុំ|ជា|គ្រូពេទ្យ|នៅទីនេះ។","khnhom chhmuah Dara. khnhom chea kru peth nov ti nih.","Tôi tên Dara. Tôi là bác sĩ ở đây."],
  ["BS","អ៊ំ|សុខសប្បាយ|ទេ?","om sok sabay te?","Bác khỏe không?"],
  ["BN","ខ្ញុំ|មិនសូវ|ស្រួលខ្លួន|ទេ។","khnhom min sov sruol khluon te.","Tôi không được khỏe lắm."],
  ["BS","ចាំបន្តិច ខ្ញុំ|នឹង|ពិនិត្យ|អ៊ំ។","cham bantech, khnhom nʉng piniit om.","Chờ một chút, tôi sẽ khám cho bác."],
  ["BN","បាទ អរគុណ។","baat, arkun.","Vâng, cảm ơn."]
 ]},
 {kind:"vocab",title:"Từ vựng",items:[
  ["ជម្រាបសួរ","chumreap suor","chum-ríp xua","xin chào (lịch sự)"],
  ["សួស្តី","suosdei","xua-x'đây","xin chào (thân mật)"],
  ["អរគុណ","arkun","o-kun","cảm ơn"],
  ["បាទ","baat","bát","vâng, dạ (người nói là nam)"],
  ["ចាស","chaas","chá","vâng, dạ (người nói là nữ)"],
  ["ទេ","te","tê","không (cuối câu)"],
  ["ខ្ញុំ","khnhom","khơ-nhôm","tôi"],
  ["គ្រូពេទ្យ","kru peth","cru pết","bác sĩ"],
  ["អ៊ំ","om","ôm","bác (người lớn tuổi)"],
  ["ឈ្មោះ","chhmuah","xơ-múa","tên"],
  ["សុខសប្បាយ","sok sabay","xốc xa-bai","khỏe mạnh, bình an"],
  ["ស្រួលខ្លួន","sruol khluon","xơ-ruôl khơ-luôn","khỏe trong người"],
  ["ពិនិត្យ","piniit","pi-nít","khám, kiểm tra"],
  ["ចាំបន្តិច","cham bantech","cham bon-tết","chờ một chút"],
  ["សុំទោស","som toh","xôm tốs","xin lỗi"],
  ["នៅទីនេះ","nov ti nih","nâu ti nis","ở đây"]
 ]},
 {kind:"grammar",title:"Ngữ pháp",points:[
  {t:"ជា = là",d:"Dùng trước danh từ chỉ nghề nghiệp, vai trò. Trước tính từ thì không dùng ជា.",ex:[["ខ្ញុំជាគ្រូពេទ្យ។","khnhom chea kru peth.","Tôi là bác sĩ."]]},
  {t:"Câu hỏi có/không: … ទេ?",d:"Thêm ទេ cuối câu để hỏi. Trả lời 'có': បាទ (nam) hoặc ចាស (nữ); 'không': ទេ.",ex:[["អ៊ំសុខសប្បាយទេ?","om sok sabay te?","Bác khỏe không?"]]},
  {t:"Xưng hô bằng từ thân tộc",d:"Giống tiếng Việt: អ៊ំ (bác), បង (anh/chị), ប្អូន (em), លោក (ông), អ្នកស្រី (bà, cô – trang trọng).",ex:[["ជម្រាបសួរ លោក។","chumreap suor lok.","Chào ông."]]}
 ],ex:[["o","ខ្ញុំ|ជា|គ្រូពេទ្យ","Tôi là bác sĩ."],["o","អ៊ំ|សុខសប្បាយ|ទេ","Bác khỏe không?"],["o","ខ្ញុំ|ឈ្មោះ|ដារ៉ា","Tôi tên Dara."],
  ["f","ខ្ញុំ ＿ គ្រូពេទ្យ។",["ជា","ទេ","អរគុណ"],0,"Tôi là bác sĩ."],
  ["f","＿ អរគុណ។ (bệnh nhân nữ đáp)",["ចាស","បាទ","អ៊ំ"],0,"Dạ, cảm ơn."]]}
]},
{id:"l06",st:1,lv:"A1",t:"Tiếp nhận: tên, tuổi, nơi ở",goal:"Hỏi tên, tuổi, nơi ở, số điện thoại và người đi cùng.",parts:[
 {kind:"dialog",title:"Làm hồ sơ nhập viện",lines:[
  ["BS","អ្នក|ឈ្មោះ|អ្វី?","neak chhmuah avei?","Bạn tên gì?"],
  ["BN","ខ្ញុំ|ឈ្មោះ|សុភា។","khnhom chhmuah Sophea.","Tôi tên Sophea."],
  ["BS","អាយុ|ប៉ុន្មាន|ឆ្នាំ?","ayu ponman chhnam?","Bao nhiêu tuổi?"],
  ["BN","សែសិប|ប្រាំ|ឆ្នាំ។","saeseb pram chhnam.","45 tuổi."],
  ["BS","រស់នៅ|ឯណា?","ruos nov ae na?","Sống ở đâu?"],
  ["BN","ខ្ញុំ|រស់នៅ|ខេត្ត|តាកែវ។","khnhom ruos nov khaet Takaev.","Tôi sống ở tỉnh Takeo."],
  ["BS","មាន|លេខទូរស័ព្ទ|ទេ?","mean lekh turosap te?","Có số điện thoại không?"],
  ["BN","មាន។","mean.","Có."],
  ["BS","នរណា|មក|ជាមួយ|អ្នក?","norna mok chea muoy neak?","Ai đến cùng bạn?"],
  ["BN","ប្តី|របស់|ខ្ញុំ។","pdei robah khnhom.","Chồng tôi."]
 ]},
 {kind:"vocab",title:"Từ vựng",items:[
  ["អ្នក","neak","nếc","bạn, anh, chị"],["អ្វី","avei","ơ-vây","gì"],["ប៉ុន្មាន","ponman","pôn-man","bao nhiêu"],
  ["ឯណា","ae na","e na","ở đâu"],["នរណា","norna","no-ro-na","ai"],["អាយុ","ayu","a-du","tuổi"],
  ["ឆ្នាំ","chhnam","xơ-năm","năm; tuổi"],["រស់នៅ","ruos nov","rúôs nâu","sống ở"],["ខេត្ត","khaet","khết","tỉnh"],
  ["ភូមិ","phum","phum","làng, ấp"],["លេខទូរស័ព្ទ","lekh turosap","lêk tu-ro-sap","số điện thoại"],["មាន","mean","mian","có"],
  ["អត់មានទេ","ot mean te","ọt mian tê","không có"],["មក","mok","mốc","đến"],["ជាមួយ","chea muoy","chia muôi","cùng với"],
  ["របស់","robah","rô-bốs","của"],["ប្តី","pdei","pơ-đây","chồng"],["ប្រពន្ធ","prapuon","pro-puôn","vợ"],
  ["កូន","kon","kôn","con"],["ម្តាយ","mdai","mơ-đai","mẹ"],["ឪពុក","ov puk","âu púk","bố"]
 ]},
 {kind:"grammar",title:"Ngữ pháp",points:[
  {t:"Từ để hỏi đứng cuối câu",d:"អ្វី (gì), ឯណា (đâu), ប៉ុន្មាន (bao nhiêu) thường đứng cuối. នរណា (ai) đứng đầu khi hỏi chủ ngữ.",ex:[["អ្នកឈ្មោះអ្វី?","neak chhmuah avei?","Bạn tên gì?"],["នរណាមកជាមួយអ្នក?","norna mok chea muoy neak?","Ai đến cùng bạn?"]]},
  {t:"Sở hữu: danh từ + (របស់) + người",d:"Có thể bỏ របស់ trong văn nói.",ex:[["ឈ្មោះខ្ញុំ","chhmuah khnhom","tên tôi"],["ប្តីរបស់ខ្ញុំ","pdei robah khnhom","chồng tôi"]]},
  {t:"មាន … ទេ? = Có … không?",d:"Trả lời មាន (có) hoặc អត់មានទេ / អត់ទេ (không có).",ex:[["មានលេខទូរស័ព្ទទេ?","mean lekh turosap te?","Có số điện thoại không?"]]}
 ],ex:[["o","អ្នក|ឈ្មោះ|អ្វី","Bạn tên gì?"],["o","អាយុ|ប៉ុន្មាន|ឆ្នាំ","Bao nhiêu tuổi?"],["o","នរណា|មក|ជាមួយ|អ្នក","Ai đến cùng bạn?"],
  ["f","អ្នករស់នៅ ＿?",["ឯណា","អ្វី","ប៉ុន្មាន"],0,"Bạn sống ở đâu?"],
  ["f","មានលេខទូរស័ព្ទ ＿?",["ទេ","ជា","នរណា"],0,"Có số điện thoại không?"]]}
]},
{id:"l07",st:1,lv:"A1",t:"Đau ở đâu? Các bộ phận cơ thể",goal:"Hỏi vị trí đau, mức độ đau và gọi tên các bộ phận cơ thể.",parts:[
 {kind:"dialog",title:"Hỏi vị trí đau",lines:[
  ["BS","អ្នក|ឈឺ|ត្រង់ណា?","neak chhʉ trang na?","Bạn đau ở đâu?"],
  ["BN","ខ្ញុំ|ឈឺ|ពោះ។","khnhom chhʉ puah.","Tôi đau bụng."],
  ["BS","ឈឺ|ត្រង់នេះ ឬ|ត្រង់នោះ?","chhʉ trang nih rʉ trang noh?","Đau chỗ này hay chỗ kia?"],
  ["BN","ត្រង់នេះ ខាងស្តាំ។","trang nih, khang sdam.","Chỗ này, bên phải."],
  ["BS","ឈឺ|ខ្លាំង|ទេ?","chhʉ khlang te?","Đau nhiều không?"],
  ["BN","ឈឺ|ខ្លាំង|ណាស់។","chhʉ khlang nas.","Đau lắm."],
  ["BS","ឈឺ|កន្លែង|ផ្សេង|ទៀត|ទេ?","chhʉ kanlaeng phseng tiet te?","Còn đau chỗ khác không?"],
  ["BN","ឈឺ|ក្បាល|បន្តិច|ដែរ។","chhʉ kbal bantech dae.","Cũng hơi đau đầu."]
 ]},
 {kind:"vocab",title:"Bộ phận cơ thể và vị trí",items:[
  ["ឈឺ","chhʉ","xư","đau; ốm"],["ត្រង់ណា","trang na","trâng na","chỗ nào"],["ត្រង់នេះ","trang nih","trâng nis","chỗ này"],
  ["ក្បាល","kbal","cơ-ban","đầu"],["ភ្នែក","phnaek","phơ-nek","mắt"],["ត្រចៀក","trachiek","tro-chiếc","tai"],
  ["ច្រមុះ","chramoh","chro-mốs","mũi"],["មាត់","moat","moát","miệng"],["ក","ko","co","cổ, họng"],
  ["ទ្រូង","trung","trung","ngực"],["ពោះ","puah","púa","bụng"],["ខ្នង","khnang","khơ-nâng","lưng"],
  ["ដៃ","dai","đai","tay"],["ជើង","cheung","chơng","chân"],["ខាងស្តាំ","khang sdam","khang x'đăm","bên phải"],
  ["ខាងឆ្វេង","khang chhveng","khang xơ-vêng","bên trái"],["ខ្លាំង","khlang","khơ-lăng","mạnh, nhiều"],["បន្តិច","bantech","bon-tết","một chút"]
 ]},
 {kind:"grammar",title:"Ngữ pháp",points:[
  {t:"ឈឺ + bộ phận = đau …",d:"Không cần từ 'ở': ឈឺក្បាល là đau đầu.",ex:[["ខ្ញុំឈឺពោះ។","khnhom chhʉ puah.","Tôi đau bụng."]]},
  {t:"A ឬ B = A hay B",d:"Dùng để hỏi lựa chọn.",ex:[["ឈឺត្រង់នេះ ឬត្រង់នោះ?","chhʉ trang nih rʉ trang noh?","Đau chỗ này hay chỗ kia?"]]},
  {t:"Mức độ: ខ្លាំង, ណាស់, បន្តិច, ដែរ",d:"ខ្លាំង (nhiều) và ណាស់ (lắm) đứng sau động từ; បន្តិច là một chút; ដែរ cuối câu nghĩa là 'cũng'.",ex:[["ឈឺខ្លាំងណាស់។","chhʉ khlang nas.","Đau lắm."]]}
 ],ex:[["o","អ្នក|ឈឺ|ត្រង់ណា","Bạn đau ở đâu?"],["o","ខ្ញុំ|ឈឺ|ក្បាល|បន្តិច","Tôi hơi đau đầu."],["o","ឈឺ|ខ្លាំង|ណាស់","Đau lắm."],
  ["f","ឈឺត្រង់នេះ ＿ ត្រង់នោះ?",["ឬ","ជា","ទេ"],0,"Đau chỗ này hay chỗ kia?"],
  ["f","ខ្ញុំឈឺ ＿។",["ពោះ","ក្បាល","ជើង"],0,"Tôi đau bụng."]]}
]},
{id:"l08",st:1,lv:"A1",t:"Triệu chứng thường gặp và thời gian",goal:"Hỏi triệu chứng, thời điểm bắt đầu và số ngày bị bệnh.",parts:[
 {kind:"dialog",title:"Hỏi triệu chứng",lines:[
  ["BS","អ្នក|មាន|អាការៈ|អ្វី|ខ្លះ?","neak mean akarak avei khlah?","Bạn có những triệu chứng gì?"],
  ["BN","ខ្ញុំ|ក្តៅខ្លួន ហើយ|ក្អក។","khnhom kdau khluon haey k'ok.","Tôi bị sốt và ho."],
  ["BS","ចាប់ផ្តើម|តាំងពី|ពេលណា?","chap phdaem tang pii pel na?","Bắt đầu từ khi nào?"],
  ["BN","តាំងពី|ម្សិលមិញ។","tang pii msel minh.","Từ hôm qua."],
  ["BS","ដកដង្ហើម|ពិបាក|ទេ?","dok danghaem pibak te?","Có khó thở không?"],
  ["BN","បន្តិចបន្តួច។","bantech bantuoch.","Một chút thôi."],
  ["BS","ក្អួត ឬ|រាគ|ទេ?","k'uot rʉ reak te?","Có nôn hay tiêu chảy không?"],
  ["BN","អត់|ទេ។","ot te.","Không."]
 ]},
 {kind:"vocab",title:"Triệu chứng và thời gian",items:[
  ["អាការៈ","akarak","a-ka-rắc","triệu chứng"],["ក្តៅខ្លួន","kdau khluon","cơ-đau khơ-luôn","sốt"],["ក្អក","k'ok","cơ-ọc","ho"],
  ["ឈឺក","chhʉ ko","xư co","đau họng"],["ហៀរសំបោរ","hier sombaor","hia xom-bao","sổ mũi"],["ក្អួត","k'uot","cơ-uốt","nôn, ói"],
  ["រាគ","reak","riếc","tiêu chảy"],["ដកដង្ហើមពិបាក","dok danghaem pibak","đốc đon-hơm pi-bác","khó thở"],["វិលមុខ","vil mukh","vil múc","chóng mặt"],
  ["អស់កម្លាំង","os kamlang","ốs com-lăng","mệt, kiệt sức"],["ចាប់ផ្តើម","chap phdaem","cháp phơ-đơm","bắt đầu"],["តាំងពី","tang pii","tăng pi","từ (khi)"],
  ["ពេលណា","pel na","pêl na","khi nào"],["ម្សិលមិញ","msel minh","mơ-xâl mênh","hôm qua"],["ថ្ងៃនេះ","thngai nih","thơ-ngai nis","hôm nay"],
  ["ថ្ងៃ","thngai","thơ-ngai","ngày"],["សប្តាហ៍","sapda","xáp-đa","tuần"],["ហើយ","haey","hơi","rồi; và"]
 ]},
 {kind:"grammar",title:"Ngữ pháp",points:[
  {t:"… ប៉ុន្មានថ្ងៃហើយ? = Mấy ngày rồi?",d:"ហើយ cuối câu nghĩa là 'rồi'. Trả lời: số + ថ្ងៃ + ហើយ.",ex:[["បីថ្ងៃហើយ។","bei thngai haey.","Ba ngày rồi."]]},
  {t:"តាំងពី + thời điểm = từ khi",d:"Dùng để nói triệu chứng bắt đầu từ lúc nào.",ex:[["តាំងពីម្សិលមិញ","tang pii msel minh","từ hôm qua"]]},
  {t:"Phủ định: មិន … ទេ / អត់ … ទេ",d:"មិន trang trọng hơn, អត់ thường dùng trong văn nói.",ex:[["ខ្ញុំមិនក្អួតទេ។","khnhom min k'uot te.","Tôi không nôn."]]},
  {t:"… អ្វីខ្លះ? = những … gì?",d:"ខ្លះ cho biết câu trả lời có thể nhiều hơn một.",ex:[["មានអាការៈអ្វីខ្លះ?","mean akarak avei khlah?","Có những triệu chứng gì?"]]}
 ],ex:[["o","ខ្ញុំ|ក្តៅខ្លួន|ហើយ|ក្អក","Tôi bị sốt và ho."],["o","បី|ថ្ងៃ|ហើយ","Ba ngày rồi."],["o","ខ្ញុំ|មិន|ក្អួត|ទេ","Tôi không nôn."],
  ["f","ឈឺ ＿ ម្សិលមិញ។",["តាំងពី","ហើយ","ទេ"],0,"Đau từ hôm qua."],
  ["f","ឈឺប៉ុន្មានថ្ងៃ ＿?",["ហើយ","ទេ","ណា"],0,"Đau mấy ngày rồi?"]]}
]},
{id:"l09",st:1,lv:"A1",t:"Khám bệnh: lời mời và yêu cầu",goal:"Mời bệnh nhân ngồi, nằm, hít thở, há miệng; báo việc sắp làm và trấn an.",parts:[
 {kind:"dialog",title:"Khám lâm sàng",lines:[
  ["BS","សូម|អង្គុយ|នៅទីនេះ។","som angkuy nov ti nih.","Mời ngồi ở đây."],
  ["BS","ខ្ញុំ|នឹង|វាស់|សម្ពាធឈាម។","khnhom nʉng voas sampeath chheam.","Tôi sẽ đo huyết áp."],
  ["BN","បាទ។","baat.","Vâng."],
  ["BS","សូម|ដកដង្ហើម|វែងៗ។","som dok danghaem veng veng.","Mời hít thở sâu."],
  ["BS","ឥឡូវ សូម|ដេក|ចុះ។","eiluv som dek choh.","Bây giờ mời nằm xuống."],
  ["BS","ឈឺ|ទេ ពេល|ខ្ញុំ|សង្កត់|ត្រង់នេះ?","chhʉ te pel khnhom sangkat trang nih?","Có đau không khi tôi ấn chỗ này?"],
  ["BN","ឈឺ!","chhʉ!","Đau!"],
  ["BS","កុំ|បារម្ភ។ ខ្ញុំ|នឹង|ពិនិត្យ|បន្តិច|ទៀត។","kom barom. khnhom nʉng piniit bantech tiet.","Đừng lo. Tôi sẽ khám thêm một chút."]
 ]},
 {kind:"vocab",title:"Lời yêu cầu khi khám",items:[
  ["សូម","som","xôm","xin, mời"],["អង្គុយ","angkuy","ong-cui","ngồi"],["ដេក","dek","đếc","nằm"],["ឈរ","chhor","xo","đứng"],
  ["ដកដង្ហើម","dok danghaem","đốc đon-hơm","thở, hít thở"],["វែងៗ","veng veng","veng veng","dài (thở sâu)"],["បើកមាត់","baek moat","bơk moát","há miệng"],
  ["លើកដៃ","laek dai","lơk đai","giơ tay"],["វាស់","voas","voás","đo"],["សម្ពាធឈាម","sampeath chheam","xom-piết xiêm","huyết áp"],
  ["សីតុណ្ហភាព","seitonhapheap","xây-tôn-ha-phiếp","nhiệt độ"],["សង្កត់","sangkat","xong-cát","ấn, đè"],["កុំ","kom","côm","đừng"],
  ["បារម្ភ","barom","ba-rom","lo lắng"],["នឹង","nʉng","nưng","sẽ"],["ពេល","pel","pêl","lúc, khi"],["ឥឡូវ","eiluv","ây-lâu","bây giờ"]
 ]},
 {kind:"grammar",title:"Ngữ pháp",points:[
  {t:"សូម + động từ = mời, xin",d:"Cách yêu cầu lịch sự nhất, dùng với mọi bệnh nhân.",ex:[["សូមបើកមាត់។","som baek moat.","Mời há miệng."]]},
  {t:"កុំ + động từ = đừng",d:"Có thể thêm សូម phía trước cho mềm hơn: សូមកុំ…",ex:[["កុំបារម្ភ។","kom barom.","Đừng lo."]]},
  {t:"នឹង + động từ = sẽ",d:"Báo trước việc mình sắp làm giúp bệnh nhân yên tâm.",ex:[["ខ្ញុំនឹងវាស់សីតុណ្ហភាព។","khnhom nʉng voas seitonhapheap.","Tôi sẽ đo nhiệt độ."]]},
  {t:"Dấu ៗ = lặp lại từ",d:"វែងៗ đọc là 'veng veng', nhấn mạnh hoặc làm nhẹ nghĩa.",ex:[["បន្តិចៗ","bantech bantech","từ từ, từng chút"]]}
 ],ex:[["o","សូម|អង្គុយ|នៅទីនេះ","Mời ngồi ở đây."],["o","សូម|ដកដង្ហើម|វែងៗ","Mời hít thở sâu."],["o","ខ្ញុំ|នឹង|វាស់|សម្ពាធឈាម","Tôi sẽ đo huyết áp."],
  ["f","＿ បារម្ភ។",["កុំ","សូម","នឹង"],0,"Đừng lo."],
  ["f","សូម ＿ មាត់។",["បើក","ដេក","លើក"],0,"Mời há miệng."]]}
]},
{id:"l10",st:1,lv:"A1",t:"Dặn uống thuốc",goal:"Dặn số lần, số viên, thời điểm uống thuốc và khi nào cần quay lại.",parts:[
 {kind:"dialog",title:"Phát thuốc",lines:[
  ["BS","នេះ|ជា|ថ្នាំ|របស់|អ្នក។","nih chea thnam robah neak.","Đây là thuốc của bạn."],
  ["BS","លេប|មួយថ្ងៃ|បី|ដង។","lep muoy thngai bei dang.","Uống ngày ba lần."],
  ["BS","ម្តង|មួយ|គ្រាប់ ក្រោយបាយ។","mdong muoy krob, kraoy bay.","Mỗi lần một viên, sau ăn."],
  ["BN","លេប|ប៉ុន្មាន|ថ្ងៃ?","lep ponman thngai?","Uống mấy ngày?"],
  ["BS","ប្រាំ|ថ្ងៃ។ កុំ|ឈប់|លេប|ខ្លួនឯង។","pram thngai. kom chhob lep khluon aeng.","Năm ngày. Đừng tự ý ngưng thuốc."],
  ["BN","បើ|ខ្ញុំ|នៅតែ|ឈឺ?","baə khnhom nov tae chhʉ?","Nếu tôi vẫn còn đau thì sao?"],
  ["BS","សូម|ត្រឡប់មកវិញ។","som tralob mok vinh.","Xin hãy quay lại khám."]
 ]},
 {kind:"vocab",title:"Thuốc và giờ uống",items:[
  ["ថ្នាំ","thnam","thơ-năm","thuốc"],["លេប","lep","lếp","uống (nuốt) thuốc"],["គ្រាប់","krob","cróp","viên"],["ដង","dang","đong","lần"],
  ["ម្តង","mdong","mơ-đong","một lần; mỗi lần"],["ក្រោយបាយ","kraoy bay","crao bai","sau ăn"],["មុនបាយ","mun bay","mun bai","trước ăn"],
  ["ពេលព្រឹក","pel pruek","pêl prức","buổi sáng"],["ពេលថ្ងៃត្រង់","pel thngai trang","pêl thơ-ngai trâng","buổi trưa"],
  ["ពេលល្ងាច","pel lngeach","pêl lơ-ngiếch","buổi chiều tối"],["មុនពេលគេង","mun pel keng","mun pêl kêng","trước khi ngủ"],
  ["ឈប់","chhob","xốp","ngưng, dừng"],["ខ្លួនឯង","khluon aeng","khơ-luôn eng","tự mình"],["បើ","baə","bơ","nếu"],
  ["នៅតែ","nov tae","nâu te","vẫn còn"],["ត្រឡប់មកវិញ","tralob mok vinh","tro-lốp mốc vinh","quay lại"],["ទឹក","tʉk","tức","nước"]
 ]},
 {kind:"grammar",title:"Ngữ pháp",points:[
  {t:"Tần suất: មួយថ្ងៃ + số + ដង",d:"Nghĩa là 'một ngày … lần'.",ex:[["មួយថ្ងៃពីរដង","muoy thngai pii dang","ngày hai lần"]]},
  {t:"Danh từ + số + lượng từ",d:"Số và lượng từ đứng sau danh từ, ngược với tiếng Việt.",ex:[["ថ្នាំពីរគ្រាប់","thnam pii krob","hai viên thuốc"]]},
  {t:"បើ … = nếu; នៅតែ = vẫn",d:"Dùng để dặn điều kiện cần quay lại.",ex:[["បើនៅតែក្តៅខ្លួន សូមត្រឡប់មកវិញ។","baə nov tae kdau khluon, som tralob mok vinh.","Nếu vẫn sốt, hãy quay lại."]]}
 ],ex:[["o","លេប|មួយថ្ងៃ|បី|ដង","Uống ngày ba lần."],["o","ម្តង|មួយ|គ្រាប់","Mỗi lần một viên."],["o","កុំ|ឈប់|លេប|ខ្លួនឯង","Đừng tự ý ngưng thuốc."],
  ["f","លេបថ្នាំ ＿បាយ។",["ក្រោយ","មុន","ពេល"],0,"Uống thuốc sau ăn."],
  ["f","＿ នៅតែឈឺ សូមត្រឡប់មកវិញ។",["បើ","កុំ","ហើយ"],0,"Nếu vẫn còn đau, hãy quay lại."]]}
]}
];

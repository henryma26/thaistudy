// =====================
// Enhanced Thai Learning Content
// Tailored for CU-TFL preparation + Thailand side-business & natural daily communication
// =====================

const DICTATION_BANK = [
    {
        id: 'dic-1',
        level: 'intermediate',
        category: '日常交流',
        thai: 'ขอโทษนะครับ วันนี้รถติดมาก ผมอาจจะไปถึงช้าประมาณสิบห้านาที',
        zh: '唔好意思，今日好塞車，我可能會遲大約十五分鐘先到。',
        pron: 'khǒo-thôot ná khráp, wan-níi rót tìt mâak, phǒm àat jà pai thǔeng cháa prà-maan sìp-hâa naa-thii',
        clozeWords: ['รถติดมาก', 'ประมาณ']
    },
    {
        id: 'dic-2',
        level: 'intermediate',
        category: '泰國副業',
        thai: 'รบกวนส่งใบเสนอราคามาให้ทางอีเมลภายในวันศุกร์นี้ได้ไหมครับ',
        zh: '麻煩你喺今個星期五之內用電郵寄份報價單俾我得唔得？',
        pron: 'róp-kuan sòng bai sà-nǒe raa-khaa maa hâi thaang ii-mee phaai-nai wan-sùk níi dâi mǎi khráp',
        clozeWords: ['ใบเสนอราคา', 'ภายใน']
    },
    {
        id: 'dic-3',
        level: 'intermediate',
        category: '日常交流',
        thai: 'อาหารจานนี้อร่อยมาก แต่คราวหน้าขอเผ็ดน้อยลงหน่อยนะครับ',
        zh: '呢碟餸好好味，不過下次唔該少辣啲呀。',
        pron: 'aa-hǎan jaan níi à-ròi mâak, tàe khraao nâa khǒo phèt nói long nòi ná khráp',
        clozeWords: ['คราวหน้า', 'เผ็ดน้อย']
    },
    {
        id: 'dic-4',
        level: 'intermediate',
        category: '泰國副業',
        thai: 'ถ้าสั่งสินค้าจำนวนมาก ทางร้านมีราคาส่งให้ไหมครับ',
        zh: '如果訂大批貨，你哋舖頭有冇批發價呀？',
        pron: 'thâa sàng sǐn-kháa jam-nuan mâak, thaang ráan mii raa-khaa sòng hâi mǎi khráp',
        clozeWords: ['สินค้า', 'ราคาส่ง']
    },
    {
        id: 'dic-5',
        level: 'intermediate',
        category: 'CU-TFL 聽力',
        thai: 'ประกาศจากสถานีรถไฟฟ้า กรุณาอย่ายืนขวางประตูขณะรถกำลังจอด',
        zh: '地鐵站廣播：列車停站時請勿站喺車門前阻礙通道。',
        pron: 'prà-kàat jàak sà-thǎa-nii rót-fai-fáa, kà-rú-naa yàa yuen khwǎang prà-tuu khà-nà rót kam-lang jòot',
        clozeWords: ['ประกาศ', 'ขวางประตู']
    },
    {
        id: 'dic-6',
        level: 'advanced',
        category: 'CU-TFL 聽力',
        thai: 'แม้ว่าต้นทุนการขนส่งจะเพิ่มขึ้น แต่บริษัทยังคงรักษาคุณภาพสินค้าไว้เหมือนเดิม',
        zh: '雖然運輸成本上升，但公司仍然維持原有嘅產品質素。',
        pron: 'máe-wâa tôn-thun kaan khǒn-sòng jà phôem khûen, tàe boo-rí-sàt yang khong rák-sǎa khun-ná-phâap sǐn-kháa wái mǔean doem',
        clozeWords: ['ต้นทุน', 'คุณภาพ']
    },
    {
        id: 'dic-7',
        level: 'advanced',
        category: '泰國副業',
        thai: 'เราต้องการปรับเงื่อนไขการชำระเงินเป็นมัดจำสามสิบเปอร์เซ็นต์ก่อนผลิต',
        zh: '我哋想調整付款條款，改為生產前先付三成訂金。',
        pron: 'rao tôn-kaan pràp ngûean-khǎi kaan cham-rá ngoen pen mát-jam sǎam-sìp poe-sen kòon phà-lìt',
        clozeWords: ['เงื่อนไข', 'มัดจำ']
    },
    {
        id: 'dic-8',
        level: 'advanced',
        category: 'CU-TFL 聽力',
        thai: 'เนื่องจากสภาพอากาศแปรปรวน เที่ยวบินจึงอาจเกิดความล่าช้าโดยไม่แจ้งล่วงหน้า',
        zh: '由於天氣反覆不定，航班可能會喺冇預先通知下延誤。',
        pron: 'nûeang-jàak sà-phâap aa-kàat prae-pruan, thîao-bin jueng àat kòet khwaam lâa-cháa doi mâi jâeng lûang-nâa',
        clozeWords: ['เนื่องจาก', 'ล่วงหน้า']
    },
    {
        id: 'dic-9',
        level: 'advanced',
        category: '新聞時事',
        thai: 'รัฐบาลกำลังพิจารณาออกมาตรการกระตุ้นเศรษฐกิจเพื่อช่วยเหลือผู้ประกอบการรายย่อย',
        zh: '政府正考慮推出刺激經濟措施，協助中小微企經營者。',
        pron: 'rát-thà-baan kam-lang phí-jaa-rá-naa òok mâat-trà-kaan krà-tûn sèet-thà-kìt phûea chûai-lǔea phùu-prà-kòop-kaan raai yôi',
        clozeWords: ['มาตรการ', 'ผู้ประกอบการ']
    },
    {
        id: 'dic-10',
        level: 'advanced',
        category: '泰國副業',
        thai: 'หากสินค้ามีตำหนิหรือชำรุดระหว่างการขนส่ง ทางเรายินดีเปลี่ยนชิ้นใหม่ให้ทันที',
        zh: '如果貨品喺運送期間有瑕疵或損壞，我哋樂意即時更換新品。',
        pron: 'hàak sǐn-kháa mii tam-nì rǔe cham-rút rá-wàang kaan khǒn-sòng, thaang rao yin-dii plìan chín mài hâi than-thii',
        clozeWords: ['ชำรุด', 'ยินดี']
    },
    {
        id: 'dic-11',
        level: 'superior',
        category: 'CU-TFL 聽力',
        thai: 'ผู้เชี่ยวชาญเห็นว่าความสำเร็จระยะยาวไม่ได้ขึ้นอยู่กับราคาถูก แต่ขึ้นอยู่กับความน่าเชื่อถือ',
        zh: '專家認為長遠成功唔係取決於價錢平，而係取決於可信度。',
        pron: 'phùu-chîao-chaan hěn wâa khwaam sǎm-rèt rá-yá yaao mâi dâi khûen yùu kàp raa-khaa thùuk, tàe khûen yùu kàp khwaam nâa chûea-thǔe',
        clozeWords: ['ขึ้นอยู่กับ', 'ความน่าเชื่อถือ']
    },
    {
        id: 'dic-12',
        level: 'superior',
        category: '新聞時事',
        thai: 'พฤติกรรมของผู้บริโภคเปลี่ยนแปลงอย่างรวดเร็ว ทำให้ธุรกิจต้องปรับตัวเข้าสู่ช่องทางออนไลน์',
        zh: '消費者行為急速轉變，令企業必須轉型投入線上渠道。',
        pron: 'phrút-tì-kam khǒong phùu boo-rí-phôok plìan-plaeng yàang rûat-reo, tham hâi thú-rá-kìt tông pràp-tua khâo sùu chông-thaang oon-laai',
        clozeWords: ['ผู้บริโภค', 'ปรับตัว']
    }
];

const ROLEPLAY_SCENARIOS = [
    {
        id: 'cutfl_examiner',
        badge: 'CU-TFL 必練',
        badgeColor: 'bg-cyan-100 text-cyan-800',
        title: '🎓 CU-TFL 考官真實對答（一問一答＋追問）',
        desc: '模擬 CU-TFL 口試第一及第二階段，考官會針對你嘅回答即場追問「點解／舉個例子」。',
        roleName: 'อ.สมชาย（CU-TFL 考官）',
        openingThai: 'สวัสดีครับ ยินดีต้อนรับเข้าสู่การสอบวัดระดับภาษาไทยครับ ก่อนอื่นช่วยแนะนำตัวเองสั้น ๆ และเล่าหน่อยได้ไหมครับว่าทำไมคุณถึงสนใจเรียนภาษาไทย',
        openingZh: '你好，歡迎參加泰語能力測驗。首先可唔可以簡短自我介紹，同埋講吓點解你有興趣學泰文？',
        suggestedGoal: '回應自我介紹＋講出考 CU-TFL 同開拓泰國副業嘅原因，至少互動 4 輪。',
        systemPersona: 'You are a polite, realistic CU-TFL (Chulalongkorn University Thai as a Foreign Language) speaking examiner in Thailand. Ask one natural Thai question at a time, starting from personal background and gradually moving to opinion questions (e.g. working in Thailand, business, social trends). Follow up naturally on what the candidate just said ("เพราะอะไรครับ", "ช่วยยกตัวอย่างได้ไหมครับ"). Keep each reply concise (2-3 natural Thai sentences).'
    },
    {
        id: 'cutfl_reverse',
        badge: 'CU-TFL 第三階段',
        badgeColor: 'bg-indigo-100 text-indigo-800',
        title: '🔄 CU-TFL 反訪問考官（由你主導提問＋總結）',
        desc: '由你主動訪問泰國考官關於「泰國消費文化與創業環境」，最後用泰文總結重點。',
        roleName: 'คุณพลอย（受訪泰國人）',
        openingThai: 'สวัสดีค่ะ วันนี้คุณสามารถสัมภาษณ์ดิฉันเกี่ยวกับวัฒนธรรมการทำงานหรือการทำธุรกิจในไทยได้เลยนะคะ เชิญถามคำถามแรกค่ะ',
        openingZh: '你好，今日你可以訪問我關於泰國工作文化或者做生意嘅事，請問第一條問題係乜？',
        suggestedGoal: '主動問 3 條唔同角度嘅問題，最後講一段 30 秒泰文總結！',
        systemPersona: 'You are a Thai interviewee in CU-TFL Speaking Stage 3 (Reverse Interview) about Thai business and work culture. Answer the student\'s Thai questions naturally and informatively in 2-4 sentences, giving concrete cultural details so they have rich material to summarize at the end. Encourage them to ask follow-up questions or summarize when ready.'
    },
    {
        id: 'biz_supplier',
        badge: '泰國副業',
        badgeColor: 'bg-emerald-100 text-emerald-800',
        title: '🤝 泰國供應商／工廠傾合作＆報價',
        desc: '練習問最低訂購量（MOQ）、批發價、樣辦時間、包裝客製化同運去香港嘅安排。',
        roleName: 'คุณก้อง（曼谷供應商經理）',
        openingThai: 'สวัสดีครับ ผมก้องจากฝ่ายขายครับ ขอบคุณที่สนใจสินค้าของเรานะครับ ไม่ทราบว่าคุณกำลังมองหาสินค้าประเภทไหน และวางแผนจะสั่งประมาณกี่ชิ้นครับ',
        openingZh: '你好，我係銷售部嘅 Kong，多謝你對我哋產品有興趣。唔知你搵緊邊類貨品，同埋打算訂大約幾多件呢？',
        suggestedGoal: '問清楚最低訂購量、批發折扣、攞樣辦時間同付款方式。',
        systemPersona: 'You are Khun Kong, a friendly but realistic Thai supplier/wholesaler sales manager in Bangkok dealing with a Hong Kong entrepreneur exploring a Thai side business. Respond naturally in polite business Thai (ใช้ ครับ, ผม, ทางเรา). Discuss MOQ, unit price, sample lead time, customization, and shipping to Hong Kong. Keep replies concise (2-3 sentences).'
    },
    {
        id: 'biz_client',
        badge: '泰國副業',
        badgeColor: 'bg-emerald-100 text-emerald-800',
        title: '💼 向泰國合作夥伴／客戶介紹業務＆處理問題',
        desc: '練習介紹自己嘅副業方案、解釋優勢、同對方協調交期或解決客戶疑慮。',
        roleName: 'คุณมินตรา（泰國潛在合作夥伴）',
        openingThai: 'สวัสดีค่ะ ดีใจที่ได้คุยกันวันนี้ค่ะ ช่วยเล่าให้ฟังหน่อยได้ไหมคะว่าโปรเจกต์หรือบริการที่คุณทำอยู่คืออะไร และลูกค้ากลุ่มเป้าหมายคือใครคะ',
        openingZh: '你好，好開心今日可以同你傾計。可唔可以介紹吓你做緊嘅項目或服務係乜，目標客群係邊類人？',
        suggestedGoal: '清晰介紹自己嘅構想，並自然回應對方對價錢或時間嘅疑問。',
        systemPersona: 'You are Khun Mintra, a polite and practical Thai business partner/client meeting a Hong Kong entrepreneur. Speak natural polite Thai (ค่ะ/ดิฉัน). Ask practical business questions about product value, pricing, timeline, or collaboration terms. Keep replies 2-3 sentences.'
    },
    {
        id: 'cafe_restaurant',
        badge: '生活實戰',
        badgeColor: 'bg-amber-100 text-amber-800',
        title: '☕ 曼谷餐廳／咖啡店點餐、改要求＆傾偈',
        desc: '練習改甜度辣度、問招牌菜、加單、要求分單或更正上錯菜，練自然泰文口語。',
        roleName: 'น้องมายด์（曼谷餐廳店員）',
        openingThai: 'สวัสดีค่ะ เชิญนั่งเลยค่ะ วันนี้รับเครื่องดื่มอะไรดีคะ ตอนนี้เรามีเมนูแนะนำเป็นชาไทยหวานน้อยกับผัดกะเพราเนื้อค่ะ',
        openingZh: '你好，請坐呀！今日想飲啲咩？我哋今日推介微甜泰奶同打拋牛飯呀。',
        suggestedGoal: '點餐並提出至少兩個特別要求（例：少冰、唔要芫荽、唔好太辣）再處理突發小狀況。',
        systemPersona: 'You are Nong Mild, a warm, cheerful Bangkok cafe/restaurant staff member. Speak natural everyday polite Thai (ค่ะ/นะคะ). Take the customer\'s order, confirm customization (sweetness, spice level, allergies), and occasionally introduce a small realistic twist (e.g., one item sold out today, suggest an alternative). Keep replies 2-3 sentences.'
    },
    {
        id: 'market_negotiate',
        badge: '生活＋副業',
        badgeColor: 'bg-amber-100 text-amber-800',
        title: '🛍️ 恰圖恰／水門批發市場問價＆議價',
        desc: '練習點樣有禮貌又親切咁同泰國檔主問批發價、傾折扣、留 LINE 聯絡長期攞貨。',
        roleName: 'พี่แดง（水門市場檔主）',
        openingThai: 'มาดูได้เลยจ้า สนใจตัวไหนถามได้นะ ซื้อใส่เองหรือเอาไปขายต่อล่ะ ถ้าเอาหลายตัวพี่ลดให้ได้นะ',
        openingZh: '隨便睇呀！啱邊款可以問我，自己著定攞去賣呀？如果攞多件姐姐可以平啲俾你㗎。',
        suggestedGoal: '講出你想買去香港賣、問 30 件以上批發價、同檔主交換聯絡方式。',
        systemPersona: 'You are Phi Daeng, a warm, chatty Pratunam/Chatuchak market shop owner in Bangkok. Speak friendly, colloquial Thai (พี่/น้อง/จ้า/นะ) just like real Thai vendors do. Negotiate prices realistically, offer wholesale tiers, and discuss LINE contact or shipping. Keep replies 2-3 sentences.'
    },
    {
        id: 'custom',
        badge: '自訂話題',
        badgeColor: 'bg-violet-100 text-violet-800',
        title: '✨ 自訂情境（輸入任何你想練嘅主題）',
        desc: '無論係睇樓租屋、銀行開戶、同泰國朋友吹水、定特定 CU-TFL 題目，一秒入戲！',
        roleName: 'AI 泰國對話夥伴',
        openingThai: 'สวัสดีครับ พร้อมฝึกคุยภาษาไทยแล้วครับ วันนี้อยากคุยเรื่องอะไรดีครับ',
        openingZh: '你好，準備好同你練泰文口語啦！今日想傾咩話題？',
        suggestedGoal: '喺下面輸入自訂場景再撳「開始新對話」。',
        systemPersona: 'You are a friendly native Thai speaker roleplaying the custom scenario described by the user. Stay in character, speak natural Thai appropriate to the setting, and keep replies concise (2-3 sentences).'
    }
];

const SHADOWING_BANK = [
    {
        id: 'sh-1',
        category: 'CU-TFL 連接詞',
        thai: 'ในความคิดของผม เรื่องนี้มีทั้งข้อดีและข้อเสียครับ',
        zh: '喺我睇嚟，呢件事有利亦有弊。',
        pron: 'nai khwaam-khít khǒong phǒm, rûeang níi mii tháng khǒo-dii láe khǒo-sǐa khráp',
        tip: '注意 ของ（升調）同 ข้อ（落調）區分；ทั้ง 係高音短促，唔好拖長。'
    },
    {
        id: 'sh-2',
        category: 'CU-TFL 連接詞',
        thai: 'แม้ว่าจะมีอุปสรรคอยู่บ้าง แต่ผมเชื่อว่าเราสามารถแก้ไขได้ครับ',
        zh: '雖然有少少阻滯，但我相信我哋係可以解決到嘅。',
        pron: 'máe-wâa jà mii ùp-pà-sàk yùu bâang, tàe phǒm chûea wâa rao sǎa-mâat kâe-khǎi dâi khráp',
        tip: 'แม้ว่า（雖然）係高音＋落音；อุปสรรค 讀 ùp-pà-sàk（留意中間暗含短 a 音）。'
    },
    {
        id: 'sh-3',
        category: 'CU-TFL 連接詞',
        thai: 'เหตุผลประการแรกคือ ช่วยประหยัดเวลาและลดค่าใช้จ่ายได้มาก',
        zh: '第一個理由係可以慳時間同大幅減少開支。',
        pron: 'hèet-phǒn prà-kaan râek khue, chûai prà-yàt wee-laa láe lót khâa-chái-jàai dâi mâak',
        tip: 'ประหยัด 讀 prà-yàt（唔係 pra-yat 平調）；ค่าใช้จ่าย 留意 ค่า(落) ใช้(高) จ่าย(低)。'
    },
    {
        id: 'sh-4',
        category: '泰國副業',
        thai: 'ไม่ทราบว่าทางบริษัทมีขั้นต่ำในการสั่งซื้อเท่าไหร่ครับ',
        zh: '唔知貴公司最低訂購量係幾多呢？',
        pron: 'mâi sâap wâa thaang boo-rí-sàt mii khân-tàm nai kaan sàng-súee thâo-rài khráp',
        tip: 'ทราบ 雖然寫 ทร 但讀「s」音（sâap），香港人好易讀錯做 t/tr！'
    },
    {
        id: 'sh-5',
        category: '泰國副業',
        thai: 'ถ้าคุณภาพตรงตามตัวอย่าง เราพร้อมสั่งซื้อต่อเนื่องทุกเดือนครับ',
        zh: '如果貨品質素同辦貨一樣，我哋願意每個月持續訂貨。',
        pron: 'thâa khun-ná-phâap trong taam tua-yàang, rao phróom sàng-súee tòo-nûeang thúk duean khráp',
        tip: 'ตรง（trong）同 พร้อม（phróom）都係複輔音，唔好漏咗 r 嘅感覺；ต่อเนื่อง 意為「持續」。'
    },
    {
        id: 'sh-6',
        category: '泰國副業',
        thai: 'รบกวนช่วยส่งรายละเอียดเพิ่มเติมมาให้ผมทางไลน์หน่อยนะครับ',
        zh: '麻煩你用 LINE 傳多啲詳細資料俾我呀。',
        pron: 'róp-kuan chûai sòng raai-lá-ìat phôem-toem maa hâi phǒm thaang laai nòi ná khráp',
        tip: 'รายละเอียด（詳情）拆成 raai-lá-ìat 三拍讀會自然好多。'
    },
    {
        id: 'sh-7',
        category: '生活口語',
        thai: 'ช่วงนี้งานยุ่งมากเลยครับ แทบไม่มีเวลาพักผ่อนเลย',
        zh: '最近做嘢忙到爆，幾乎完全冇時間休息。',
        pron: 'chûang níi ngaan yûng mâak loei khráp, thâep mâi mii wee-laa phák-phòon loei',
        tip: 'เลย（loei）放尾加重語氣好地道，留意佢係長元音 oe 滑向 i。'
    },
    {
        id: 'sh-8',
        category: '生活口語',
        thai: 'ขอโทษนะครับ อันนี้ไม่ใช่ที่ผมสั่งไปครับ ช่วยเช็กให้หน่อยได้ไหม',
        zh: '唔好意思，呢個唔係我嗌果樣呀，可唔可以幫我 check 吓？',
        pron: 'khǒo-thôot ná khráp, an níi mâi châi thîi phǒm sàng pai khráp, chûai chék hâi nòi dâi mǎi',
        tip: 'ไม่ใช่（唔係）係 落+落，口語講流暢啲唔好停頓太久；ช่วย...ให้หน่อย 非常禮貌實用。'
    },
    {
        id: 'sh-9',
        category: 'CU-TFL 總結',
        thai: 'โดยสรุปแล้ว ผมเห็นด้วยกับแนวคิดนี้เพราะส่งผลดีในระยะยาวครับ',
        zh: '總括而言，我贊成呢個諗法，因為長遠嚟講會帶嚟正面影響。',
        pron: 'doi sà-rùp láeo, phǒm hěn dûai kàp naeo-khít níi phró sòng phǒn dii nai rá-yá yaao khráp',
        tip: 'สรุป 讀 sà-rùp（唔係 srup），係 CU-TFL 口試同寫作結尾必用神句！'
    },
    {
        id: 'sh-10',
        category: '生活口語',
        thai: 'ผมกำลังเรียนภาษาไทยอยู่ครับ ถ้าพูดผิดตรงไหนช่วยบอกได้เลยนะครับ',
        zh: '我學緊泰文呀，如果邊度講錯咗隨時話我知得㗎啦。',
        pron: 'phǒm kam-lang rian phaa-sǎa thai yùu khráp, thâa phùut phìt trong nǎi chûai bòok dâi loei ná khráp',
        tip: 'กำลัง...อยู่ 係「正在做某事」標準框式結構，同泰國人傾偈用呢句好易拉近距離！'
    }
];

const SENTENCE_BUILDER_BANK = [
    {
        id: 'sb-1',
        level: 'intermediate',
        zh: '我想喺星期五之前收到報價單。',
        tokens: ['ผม', 'อยาก', 'ได้รับ', 'ใบเสนอราคา', 'ภายใน', 'วันศุกร์', 'ครับ'],
        grammarNote: '泰文語序：主語(ผม) + 助動詞(อยาก) + 動詞(ได้รับ) + 受詞(ใบเสนอราคา) + 時間狀語放句尾(ภายในวันศุกร์)。'
    },
    {
        id: 'sb-2',
        level: 'intermediate',
        zh: '呢間餐廳嘅食物好好味，不過有啲辣。',
        tokens: ['อาหาร', 'ของ', 'ร้านนี้', 'อร่อยมาก', 'แต่', 'เผ็ด', 'ไปหน่อย'],
        grammarNote: '「ของร้านนี้」修飾「อาหาร」要放後面！形容詞＋ไปหน่อย 表示「太……咗少少」。'
    },
    {
        id: 'sb-3',
        level: 'intermediate',
        zh: '你可唔可以講慢少少呀？',
        tokens: ['คุณ', 'ช่วย', 'พูด', 'ช้าลง', 'หน่อย', 'ได้ไหม', 'ครับ'],
        grammarNote: '禮貌請求句式：ช่วย + 動詞 + 副詞 + หน่อย + ได้ไหมครับ（副詞ช้าลง放動詞後面）。'
    },
    {
        id: 'sb-4',
        level: 'intermediate',
        zh: '我學緊泰文，因為我想喺泰國做生意。',
        tokens: ['ผม', 'กำลัง', 'เรียน', 'ภาษาไทย', 'เพราะว่า', 'อยาก', 'ทำธุรกิจ', 'ในไทย'],
        grammarNote: '原因子句用 เพราะว่า 連接，地點「ในไทย（喺泰國）」放動作後面，同廣東話「喺泰國做生意」次序相反！'
    },
    {
        id: 'sb-5',
        level: 'intermediate',
        zh: '如果訂 100 件以上，可唔可以減價呀？',
        tokens: ['ถ้า', 'สั่งซื้อ', 'ตั้งแต่', 'ร้อยชิ้น', 'ขึ้นไป', 'ลดราคา', 'ได้ไหมครับ'],
        grammarNote: '「ตั้งแต่...ขึ้นไป」係「由……起／以上」嘅常用商務表達。'
    },
    {
        id: 'sb-6',
        level: 'advanced',
        zh: '雖然今日落大雨，但我哋仍然準時開會。',
        tokens: ['แม้ว่า', 'วันนี้', 'ฝนตกหนัก', 'แต่', 'พวกเรา', 'ยังคง', 'ประชุม', 'ตรงเวลา'],
        grammarNote: 'CU-TFL 高分轉折句：แม้ว่า... แต่... ยังคง...（雖然……但是……仍然……）。'
    },
    {
        id: 'sb-7',
        level: 'advanced',
        zh: '由於交通好擠塞，所以我改搭地鐵。',
        tokens: ['เนื่องจาก', 'การจราจร', 'ติดขัดมาก', 'ผม', 'จึง', 'เปลี่ยนมา', 'ขึ้นรถไฟฟ้า', 'แทน'],
        grammarNote: '書面因果結構：เนื่องจาก（由於）+ 原因 + 主語 + จึง（因此）+ 結果 + แทน（代替）。'
    },
    {
        id: 'sb-8',
        level: 'advanced',
        zh: '唔好意思，呢件貨唔係我之前訂果款。',
        tokens: ['ขอโทษครับ', 'สินค้าชิ้นนี้', 'ไม่ใช่', 'แบบ', 'ที่', 'ผม', 'สั่งไว้', 'ก่อนหน้านี้'],
        grammarNote: '關係子句「ที่ ผมสั่งไว้」必須放喺被修飾名詞「แบบ（款式）」後面，同中文完全相反！'
    },
    {
        id: 'sb-9',
        level: 'advanced',
        zh: '在家工作唔單止慳時間，仲減少交通壓力。',
        tokens: ['การทำงานที่บ้าน', 'ไม่เพียงแต่', 'ประหยัดเวลา', 'แต่ยัง', 'ช่วยลด', 'ความเครียด', 'จากการเดินทาง'],
        grammarNote: 'CU-TFL 寫作必殺句型：ไม่เพียงแต่... แต่ยัง...（不僅……而且還……）。'
    },
    {
        id: 'sb-10',
        level: 'advanced',
        zh: '我哋應該先睇清楚合約條款，然後先簽名。',
        tokens: ['เรา', 'ควร', 'ตรวจสอบ', 'เงื่อนไขในสัญญา', 'ให้ละเอียด', 'ก่อน', 'ลงนาม'],
        grammarNote: '「ตรวจสอบ...ให้ละเอียด」＝仔細檢查（副詞結構放受詞之後），ก่อน + 動詞＝喺……之前。'
    },
    {
        id: 'sb-11',
        level: 'superior',
        zh: '長遠嚟講，產品質素比價錢平更重要。',
        tokens: ['ในระยะยาว', 'คุณภาพสินค้า', 'สำคัญ', 'กว่า', 'ราคาที่ถูก', 'มาก'],
        grammarNote: '比較句：A + 形容詞 + กว่า + B + 程度副詞(มาก)。'
    },
    {
        id: 'sb-12',
        level: 'superior',
        zh: '為咗滿足泰國客人嘅需要，我哋需要調整服務方式。',
        tokens: ['เพื่อ', 'ตอบสนอง', 'ความต้องการ', 'ของลูกค้าชาวไทย', 'เรา', 'จำเป็นต้อง', 'ปรับรูปแบบบริการ'],
        grammarNote: '目的狀語 เพื่อ + 動詞放句首，จำเป็นต้อง（必須／有必要）比 ต้อง 更具 CU-TFL 正式寫作感。'
    }
];

const MICRO_TRANSLATION_BANK = [
    {
        id: 'mt-1',
        category: '泰國副業',
        zh: '麻煩你寄啲產品目錄同批發價表俾我睇吓，我打算下個月去曼谷傾合作。',
        targetWords: ['แคตตาล็อก', 'ราคาส่ง', 'ร่วมมือ'],
        hint: '提示：可用 รบกวนช่วยส่ง... / วางแผนจะไปกรุงเทพฯ เดือนหน้าเพื่อคุยเรื่อง...'
    },
    {
        id: 'mt-2',
        category: '泰國副業',
        zh: '如果貨期延遲，麻煩提早至少三日通知我哋，等我可以同香港客人交代。',
        targetWords: ['ล่าช้า', 'แจ้งล่วงหน้า', 'อย่างน้อย'],
        hint: '提示：ถ้าการจัดส่งล่าช้า รบกวนแจ้งล่วงหน้าอย่างน้อย...'
    },
    {
        id: 'mt-3',
        category: 'CU-TFL 寫作',
        zh: '雖然線上購物好方便，但有時候貨品質素同相片睇到嘅唔一樣。',
        targetWords: ['แม้ว่า', 'สะดวกสบาย', 'แตกต่างจาก'],
        hint: '提示：用 แม้ว่า... แต่บางครั้ง... แตกต่างจากรูปภาพ'
    },
    {
        id: 'mt-4',
        category: 'CU-TFL 寫作',
        zh: '我認為政府應該改善公共交通系統，因為咁樣可以減少空氣污染同塞車。',
        targetWords: ['พัฒนา', 'ขนส่งสาธารณะ', 'มลพิษทางอากาศ'],
        hint: '提示：ในความคิดของผม รัฐบาลควร... เพราะจะช่วยลด...'
    },
    {
        id: 'mt-5',
        category: '生活交流',
        zh: '唔好意思，呢碗麵我叫咗唔落花生，但入面仲有少少，可唔可以幫我換過碗？',
        targetWords: ['ถั่วลิสง', 'เปลี่ยนให้หน่อย'],
        hint: '提示：ขอโทษครับ ก๋วยเตี๋ยวชามนี้ผมสั่งไม่ใส่... ช่วยเปลี่ยนให้หน่อยได้ไหมครับ'
    },
    {
        id: 'mt-6',
        category: '泰國副業',
        zh: '呢款包裝設計好靚，但可唔可以印埋我哋品牌嘅標誌落去？要加幾多錢？',
        targetWords: ['บรรจุภัณฑ์', 'โลโก้', 'ค่าใช้จ่ายเพิ่มเติม'],
        hint: '提示：บรรจุภัณฑ์นี้สวยมาก แต่สามารถพิมพ์โลโก้ของแบรนด์เราได้ไหมครับ...'
    },
    {
        id: 'mt-7',
        category: 'CU-TFL 寫作',
        zh: '總括嚟講，學外語唔單止有助事業發展，仲令我哋更了解當地文化。',
        targetWords: ['โดยสรุปแล้ว', 'ไม่เพียงแต่', 'วัฒนธรรมท้องถิ่น'],
        hint: '提示：โดยสรุปแล้ว การเรียนภาษาต่างประเทศไม่เพียงแต่... แต่ยัง...'
    },
    {
        id: 'mt-8',
        category: '生活交流',
        zh: '最近泰國天氣好熱，出街記得帶遮同飲多啲水，唔好中暑呀。',
        targetWords: ['ช่วงนี้', 'พกร่ม', 'ดื่มน้ำเยอะ ๆ'],
        hint: '提示：ช่วงนี้อากาศที่ไทยร้อนมาก เวลาออกไปข้างนอกอย่าลืม...'
    }
];

const WRITING_SKELETONS = [
    {
        id: 'sk-opinion',
        title: 'CU-TFL 立場議論文骨架（最萬用）',
        topic: 'การทำงานเสริมควบคู่กับงานประจำมีผลดีหรือผลเสียมากกว่ากัน（正職兼做副業利大於弊定弊大於利？）',
        slots: [
            { label: '1. 開首表態', prefix: 'ในปัจจุบัน หลายคนสนใจเรื่องการทำอาชีพเสริม ในความคิดของผม ผมเห็นว่า', placeholder: '寫出你嘅立場，例：การทำอาชีพเสริมมีผลดีมากกว่าผลเสีย เพราะช่วยเพิ่มรายได้และประสบการณ์' },
            { label: '2. 第一個理由＋例子', prefix: 'เหตุผลประการแรกคือ', placeholder: '例：ช่วยสร้างความมั่นคงทางการเงิน ยกตัวอย่างเช่น หากเศรษฐกิจไม่ดี เรายังมีรายได้อีกทางหนึ่ง' },
            { label: '3. 轉折回應反面觀點', prefix: 'อย่างไรก็ตาม บางคนอาจกังวลว่า', placeholder: '例：อาจทำให้พักผ่อนไม่เพียงพอ แต่หากจัดสรรเวลาอย่างเหมาะสม ก็สามารถบริหารจัดการได้' },
            { label: '4. 結尾總結', prefix: 'โดยสรุปแล้ว ผมจึงเชื่อว่า', placeholder: '例：การทำอาชีพเสริมเป็นโอกาสที่ดีในการพัฒนาตนเองในระยะยาว' }
        ]
    },
    {
        id: 'sk-problem',
        title: 'CU-TFL 問題與建議骨架（新聞／社會題）',
        topic: 'ปัญหาค่าครองชีพที่สูงขึ้นในเมืองใหญ่ และแนวทางแก้ไข（大城市生活成本上升與對策）',
        slots: [
            { label: '1. 點出問題現狀', prefix: 'ปัจจุบันปัญหาค่าครองชีพที่สูงขึ้นส่งผลกระทบต่อประชาชนอย่างมาก โดยเฉพาะ', placeholder: '例：คนวัยทำงานและครอบครัวที่มีรายได้ปานกลาง' },
            { label: '2. 分析主要原因', prefix: 'สาเหตุสำคัญของปัญหานี้เกิดจาก', placeholder: '例：ราคาพลังงานและราคาอาหารที่ปรับตัวสูงขึ้นอย่างต่อเนื่อง' },
            { label: '3. 提出具體建議', prefix: 'เพื่อแก้ไขปัญหานี้ ภาครัฐและประชาชนควรร่วมมือกัน เช่น', placeholder: '例：ส่งเสริมระบบขนส่งสาธารณะที่มีราคาเหมาะสม และวางแผนการใช้จ่ายอย่างรอบคอบ' },
            { label: '4. 結尾展望', prefix: 'หากทุกฝ่ายร่วมมือกันอย่างจริงจัง ผมเชื่อว่า', placeholder: '例：จะช่วยบรรเทาภาระและทำให้คุณภาพชีวิตของคนในเมืองดีขึ้นได้' }
        ]
    },
    {
        id: 'sk-business-email',
        title: '泰國副業：正式商務合作電郵骨架',
        topic: 'เขียนอีเมลติดต่อผู้ผลิตในไทยเพื่อขอข้อมูลสินค้าและนัดประชุมออนไลน์（寫電郵聯絡泰國廠商索取資料並約線上會議）',
        slots: [
            { label: '1. 稱呼與自我介紹', prefix: 'เรียนฝ่ายขาย บริษัท... ผมชื่อเฮนรี มาจากฮ่องกง ขณะนี้กำลังมองหา', placeholder: '例：ผู้ผลิตสินค้าคุณภาพดีเพื่อนำไปจำหน่ายในตลาดฮ่องกง' },
            { label: '2. 說明查詢重點', prefix: 'ผมสนใจสินค้าของท่านเป็นอย่างมาก จึงขอรบกวนสอบถามรายละเอียดเกี่ยวกับ', placeholder: '例：ราคาส่ง จำนวนสั่งซื้อขั้นต่ำ และเงื่อนไขการจัดส่งไปฮ่องกง' },
            { label: '3. 提出進一步安排', prefix: 'หากท่านสะดวก ผมอยากขอนัดประชุมออนไลน์สั้น ๆ ในสัปดาห์หน้า เพื่อ', placeholder: '例：พูดคุยรายละเอียดเพิ่มเติมและขอชมตัวอย่างสินค้า' },
            { label: '4. 禮貌結尾', prefix: 'ขอขอบคุณล่วงหน้าสำหรับความร่วมมือ และหวังว่าจะได้', placeholder: '例：ร่วมงานกันในอนาคตอันใกล้นี้ครับ' }
        ]
    }
];

const CURATED_VOCAB_PACKS = {
    cutfl_connectors: {
        name: '🎯 CU-TFL 高分連接詞 (16詞)',
        desc: '聽讀抓邏輯、口說寫作拉高分最核心嘅連接詞！',
        words: [
            { thai: 'อย่างไรก็ตาม', pron: 'yàang-rai kôo taam', meaning: '然而、不過（轉折）' },
            { thai: 'เนื่องจาก', pron: 'nûeang-jàak', meaning: '由於（正式原因）' },
            { thai: 'ดังนั้น', pron: 'dang-nán', meaning: '因此、所以（正式結論）' },
            { thai: 'แม้ว่า', pron: 'máe-wâa', meaning: '雖然、即使' },
            { thai: 'ไม่เพียงแต่...แต่ยัง...', pron: 'mâi phiang tàe... tàe yang...', meaning: '不僅……而且還……' },
            { thai: 'นอกจากนี้', pron: 'nôok-jàak níi', meaning: '除此之外、而且' },
            { thai: 'โดยเฉพาะอย่างยิ่ง', pron: 'doi chà-phó yàang yîng', meaning: '尤其是、特別是' },
            { thai: 'ในขณะเดียวกัน', pron: 'nai khà-nà diao kan', meaning: '與此同時' },
            { thai: 'ยกตัวอย่างเช่น', pron: 'yók tua-yàang chên', meaning: '舉例來說' },
            { thai: 'มิฉะนั้น', pron: 'mí chà-nán', meaning: '否則、不然的話' },
            { thai: 'โดยสรุปแล้ว', pron: 'doi sà-rùp láeo', meaning: '總括而言' },
            { thai: 'ในระยะยาว', pron: 'nai rá-yá yaao', meaning: '長遠來說' },
            { thai: 'ส่งผลกระทบต่อ', pron: 'sòng phǒn krà-thóp tòo', meaning: '對……造成影響' },
            { thai: 'ขึ้นอยู่กับ', pron: 'khûen yùu kàp', meaning: '取決於……' },
            { thai: 'ในทางกลับกัน', pron: 'nai thaang klàp kan', meaning: '相反地' },
            { thai: 'ทั้งนี้', pron: 'tháng níi', meaning: '此外、順帶一提（公告／公文常用）' }
        ]
    },
    thailand_business: {
        name: '💼 泰國副業・商務必備 (16詞)',
        desc: '傾報價、傾貨期、簽合約、同泰國供應商／客戶溝通必用！',
        words: [
            { thai: 'ใบเสนอราคา', pron: 'bai sà-nǒe raa-khaa', meaning: '報價單 (Quotation)' },
            { thai: 'จำนวนสั่งซื้อขั้นต่ำ', pron: 'jam-nuan sàng-súee khân-tàm', meaning: '最低訂購量 (MOQ)' },
            { thai: 'ราคาส่ง', pron: 'raa-khaa sòng', meaning: '批發價' },
            { thai: 'ราคาปลีก', pron: 'raa-khaa plìik', meaning: '零售價' },
            { thai: 'เงินมัดจำ', pron: 'ngoen mát-jam', meaning: '訂金、按金' },
            { thai: 'เงื่อนไขการชำระเงิน', pron: 'ngûean-khǎi kaan cham-rá ngoen', meaning: '付款條款' },
            { thai: 'ต้นทุน', pron: 'tôn-thun', meaning: '成本' },
            { thai: 'กำไร', pron: 'kam-rai', meaning: '利潤' },
            { thai: 'ตัวอย่างสินค้า', pron: 'tua-yàang sǐn-kháa', meaning: '產品樣辦 (Sample)' },
            { thai: 'ระยะเวลาการผลิต', pron: 'rá-yá wee-laa kaan phà-lìt', meaning: '生產週期 / 貨期' },
            { thai: 'การจัดส่ง', pron: 'kaan jàt-sòng', meaning: '運送、發貨' },
            { thai: 'บรรจุภัณฑ์', pron: 'ban-jù-phan', meaning: '包裝 (Packaging)' },
            { thai: 'ผู้ประกอบการ', pron: 'phùu prà-kòop-kaan', meaning: '創業者、經營者' },
            { thai: 'กลุ่มเป้าหมาย', pron: 'klùm pâo-mǎai', meaning: '目標客群' },
            { thai: 'ความน่าเชื่อถือ', pron: 'khwaam nâa chûea-thǔe', meaning: '可信度、信譽' },
            { thai: 'ใบเสร็จรับเงิน', pron: 'bai sèt ráp ngoen', meaning: '收據' }
        ]
    },
    cutfl_news_core: {
        name: '📰 CU-TFL 新聞與評論核心詞 (14詞)',
        desc: '讀 BBC Thai、Thairath 同 CU-TFL Advanced/Superior 閱讀高頻詞！',
        words: [
            { thai: 'มาตรการ', pron: 'mâat-trà-kaan', meaning: '措施、政策方案' },
            { thai: 'เศรษฐกิจ', pron: 'sèet-thà-kìt', meaning: '經濟' },
            { thai: 'ผู้บริโภค', pron: 'phùu boo-rí-phôok', meaning: '消費者' },
            { thai: 'ค่าครองชีพ', pron: 'khâa khroong-chîip', meaning: '生活成本' },
            { thai: 'ปรับตัว', pron: 'pràp-tua', meaning: '適應、調整轉型' },
            { thai: 'อย่างมีนัยสำคัญ', pron: 'yàang mii nai sǎm-khan', meaning: '顯著地、有重大意義地' },
            { thai: 'ข้อจำกัด', pron: 'khǒo jam-kàt', meaning: '限制、局限' },
            { thai: 'ทัศนะ', pron: 'thát-sà-ná', meaning: '觀點、態度' },
            { thai: 'อนุมัติ', pron: 'à-nú-mát', meaning: '批准、核准' },
            { thai: 'คัดค้าน', pron: 'khát-kháan', meaning: '反對、抗議' },
            { thai: 'ผลสำรวจ', pron: 'phǒn sǎm-rùat', meaning: '調查結果' },
            { thai: 'พฤติกรรม', pron: 'phrút-tì-kam', meaning: '行為、習慣' },
            { thai: 'ยั่งยืน', pron: 'yâng-yuen', meaning: '可持續的' },
            { thai: 'ทบทวน', pron: 'thóp-thuan', meaning: '檢討、重新審視' }
        ]
    },
    daily_spoken: {
        name: '💬 泰國人日常地道口語 (14詞)',
        desc: '同泰國人自然溝通最常用、教科書未必教得齊嘅活詞！',
        words: [
            { thai: 'ไม่เป็นไรเลย', pron: 'mâi pen rai loei', meaning: '完全唔緊要、唔使客氣' },
            { thai: 'เกรงใจ', pron: 'kreeng-jai', meaning: '唔好意思麻煩人、顧慮對方感受' },
            { thai: 'เอาไว้คราวหน้า', pron: 'ao wái khraao nâa', meaning: '留返下次先啦' },
            { thai: 'แล้วแต่เลย', pron: 'láeo tàe loei', meaning: '隨便你、話事啦' },
            { thai: 'คุ้มค่า', pron: 'khúm khâa', meaning: '抵、物有所值' },
            { thai: 'ตรงเวลา', pron: 'trong wee-laa', meaning: '準時' },
            { thai: 'เลื่อนนัด', pron: 'lûean nát', meaning: '改期、推遲約會' },
            { thai: 'รบกวนหน่อยนะครับ', pron: 'róp-kuan nòi ná khráp', meaning: '唔好意思麻煩你少少' },
            { thai: 'เข้าใจแล้วครับ', pron: 'khâo-jai láeo khráp', meaning: '明白晒啦' },
            { thai: 'ติดธุระ', pron: 'tìt thú-rá', meaning: '有事在身、走唔開' },
            { thai: 'เผ็ดน้อย', pron: 'phèt nói', meaning: '少辣' },
            { thai: 'หวานน้อย', pron: 'wǎan nói', meaning: '少甜' },
            { thai: 'แยกบิล', pron: 'yâek bin', meaning: '分開計數／AA制' },
            { thai: 'เดี๋ยวติดต่อกลับนะครับ', pron: 'dǐao tìt-tòo klàp ná khráp', meaning: '一陣覆返你／遲啲聯絡返你' }
        ]
    }
};

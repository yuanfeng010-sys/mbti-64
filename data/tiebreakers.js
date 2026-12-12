/** 接近中点时每维补充三个场景，选择只代表本次偏好。 */
window.MBTI_TIEBREAKERS = {
  dimNames: {
    EI: 'E 外向 vs I 内向（能量来源）',
    SN: 'N 直觉 vs S 实感（信息视角）',
    TF: 'T 思考 vs F 情感（决策内核）',
    JP: 'J 判断 vs P 知觉（生活节奏）',
    AO: 'A 果断 vs O 纠结（行动稳态）',
    HC: 'H 温暖 vs C 高冷（人际温度）',
  },

  general: {
    EI: [
      {
        id: 'tb_g_ei_1', dim: 'EI', tag: '聚会之后',
        prompt: '跟三位老朋友愉快地聚了半天，傍晚还有一小时。哪种休息更让你充满精力？',
        optionA: { pole: 1, title: '继续坐坐', desc: '和他们一起喝茶闲聊。' },
        optionB: { pole: -1, title: '单独散步', desc: '自己沿着附近的小路走走。' },
      },
      {
        id: 'tb_g_ei_2', dim: 'EI', tag: '找个主意',
        prompt: '两位老同学请你一起想个聚会主题。哪种过程更容易让你想到点子？',
        optionA: { pole: 1, title: '一起讨论', desc: '边说边接着彼此的想法往下想。' },
        optionB: { pole: -1, title: '先想再聊', desc: '先自己琢磨几分钟，再交流想法。' },
      },
      {
        id: 'tb_g_ei_3', dim: 'EI', tag: '活动中场',
        prompt: '参加了一上午的手工课，课间有十分钟自由时间。你怎么放松？',
        optionA: { pole: 1, title: '和邻座聊聊', desc: '跟刚认识的邻座聊聊刚才的作品。' },
        optionB: { pole: -1, title: '自己歇一会儿', desc: '在窗边安静地看看自己做的东西。' },
      },
    ],
    SN: [
      {
        id: 'tb_g_sn_1', dim: 'SN', tag: '听一段经历',
        prompt: '老朋友说起第一次搬家的经历，你最先想多听一点什么？',
        optionA: { pole: 1, title: '经历的意义', desc: '这次搬家后来给他的生活带来什么变化。' },
        optionB: { pole: -1, title: '当时的情景', desc: '他第一次打开新家大门时看见了什么。' },
      },
      {
        id: 'tb_g_sn_2', dim: 'SN', tag: '学习方法',
        prompt: '有人教你做一种从没做过的点心，你更想从哪里开始？',
        optionA: { pole: 1, title: '了解原理', desc: '先听为何面团能变得这么松软。' },
        optionB: { pole: -1, title: '观察做法', desc: '先看一次从和面到出炉的过程。' },
      },
      {
        id: 'tb_g_sn_3', dim: 'SN', tag: '一张照片',
        prompt: '看到一张旧街区的照片，什么最先留住你的注意力？',
        optionA: { pole: 1, title: '可能的故事', desc: '住在这里的人可能过着怎样的生活。' },
        optionB: { pole: -1, title: '看见的细节', desc: '老店门前的招牌和墙面的颜色。' },
      },
    ],
    TF: [
      {
        id: 'tb_g_tf_1', dim: 'TF', tag: '面试落选',
        prompt: '认识三年的好友刚面试落选，说“我想诉诉苦，也想听听建议”。你会听他讲完，两句话你更想先说哪句？',
        optionA: { pole: 1, title: '先找卡点', desc: '“我陪你捋一捋，哪一段最不顺？”' },
        optionB: { pole: -1, title: '先接感受', desc: '“准备了这么久，听到结果很失落吧？”' },
      },
      {
        id: 'tb_g_tf_2', dim: 'TF', tag: '分配时间',
        prompt: '两位相识一年的室友都想周末用客厅招待朋友。两人都能调整时间。你建议先讨论什么？',
        optionA: { pole: 1, title: '分配标准', desc: '先看看按上次的轮换顺序该谁先用。' },
        optionB: { pole: -1, title: '各自的需要', desc: '先听听这个时间对两个人各有什么意义。' },
      },
      {
        id: 'tb_g_tf_3', dim: 'TF', tag: '挑选去处',
        prompt: '和相识五年的朋友选旅行目的地，两地都喜欢，花费相同。哪个理由更打动你？',
        optionA: { pole: 1, title: '时间合适', desc: '路上花的时间更短，能多玩半天。' },
        optionB: { pole: -1, title: '意义特别', desc: '这里是你们一直想共同留下回忆的地方。' },
      },
    ],
    JP: [
      {
        id: 'tb_g_jp_1', dim: 'JP', tag: '约好见面',
        prompt: '和认识三年的好友约好周六出门，两人都空。你更喜欢怎样安排？',
        optionA: { pole: 1, title: '提前选好', desc: '周五就商量好先去哪里。' },
        optionB: { pole: -1, title: '到时商量', desc: '周六碰头再看想去哪儿。' },
      },
      {
        id: 'tb_g_jp_2', dim: 'JP', tag: '打理房间',
        prompt: '一个空闲下午要整理房间，时间很充裕。你更喜欢怎么开始？',
        optionA: { pole: 1, title: '先分好步骤', desc: '动手之前把先后顺序排好。' },
        optionB: { pole: -1, title: '做起来再看', desc: '先整理一处，再看接下来顺手做什么。' },
      },
      {
        id: 'tb_g_jp_3', dim: 'JP', tag: '自由时间',
        prompt: '明天有半天独处时间，几种消遣都很喜欢。你更想怎样过？',
        optionA: { pole: 1, title: '提前安排', desc: '今晚定好明天主要做什么。' },
        optionB: { pole: -1, title: '保留选择', desc: '等明天醒来再挑感兴趣的事。' },
      },
    ],
    AO: [
      {
        id: 'tb_g_ao_1', dim: 'AO', tag: '挑好礼物',
        prompt: '给老朋友选好礼物后，离付款还有时间。两件都合适，你更接近哪种心情？',
        optionA: { pole: 1, title: '选好了就行', desc: '我对刚选的这件已经很放心了。' },
        optionB: { pole: -1, title: '再看一眼', desc: '两件再比较一遍，我会更放心。' },
      },
      {
        id: 'tb_g_ao_2', dim: 'AO', tag: '刚才的谈话',
        prompt: '你刚向一位普通同事解释了换班原因，对方说理解了。你接下来更像哪种状态？',
        optionA: { pole: 1, title: '谈妥就放下', desc: '觉得刚才表达得合适，心思转到下一件事。' },
        optionB: { pole: -1, title: '回想一下', desc: '在心里再想一遍刚才的措辞。' },
      },
      {
        id: 'tb_g_ao_3', dim: 'AO', tag: '选定方案',
        prompt: '你给自己选好了出行路线，没出现新消息。哪种方式让你更安心？',
        optionA: { pole: 1, title: '沿用刚才的判断', desc: '照选好的路线走。' },
        optionB: { pole: -1, title: '再核对一次', desc: '把另一条路线也拿出来看一眼再出发。' },
      },
    ],
    HC: [
      {
        id: 'tb_g_hc_1', dim: 'HC', tag: '表达感谢',
        prompt: '刚搬来的邻居帮你接住了快掉的纸箱。哪种道谢更像你？',
        optionA: { pole: 1, title: '把心情说出来', desc: '“太谢谢了，你帮我松了好大一口气！”' },
        optionB: { pole: -1, title: '简短地道谢', desc: '微笑着说“谢谢你帮忙”。' },
      },
      {
        id: 'tb_g_hc_2', dim: 'HC', tag: '迎接老友',
        prompt: '一年没见的好友从车站出来了。你怎样传达见到他的高兴？',
        optionA: { pole: 1, title: '热情地招呼', desc: '笑着说“终于见到你了，真想你！”' },
        optionB: { pole: -1, title: '含蓄地迎接', desc: '微笑着接过行李，说“走，回家”。' },
      },
      {
        id: 'tb_g_hc_3', dim: 'HC', tag: '祝贺进步',
        prompt: '同组半年的同事第一次独立完成了一个难题，你很替他高兴。你会怎样祝贺？',
        optionA: { pole: 1, title: '说出喜悦', desc: '“太棒了！听着我都替你开心！”' },
        optionB: { pole: -1, title: '平实地肯定', desc: '“这次做得真不错。”说完朝他笑笑。' },
      },
    ],
  },

  gay: {
    EI: [
      {
        id: 'tb_q_ei_1', dim: 'EI', tag: '约会结束',
        prompt: '和交往半年的男友过了愉快的一天。回去前还有半小时，怎样休息更能恢复精神？',
        optionA: { pole: 1, title: '接着聊聊', desc: '再坐一会儿，跟他聊点今天的趣事。' },
        optionB: { pole: -1, title: '独自放松', desc: '一个人安静地走一段回家的路。' },
      },
      {
        id: 'tb_q_ei_2', dim: 'EI', tag: '旅行点子',
        prompt: '跟认识三年的两位朋友想一次短途旅行的玩法。你怎样更容易有灵感？',
        optionA: { pole: 1, title: '一起接话', desc: '听着彼此的主意往下聊。' },
        optionB: { pole: -1, title: '先独自想', desc: '各想一会儿再来分享。' },
      },
      {
        id: 'tb_q_ei_3', dim: 'EI', tag: '周末活动',
        prompt: '参加一上午的球友聚会，午休时怎么过更让你放松？',
        optionA: { pole: 1, title: '和队友吃饭', desc: '同几位熟悉的队友边吃边聊天。' },
        optionB: { pole: -1, title: '自己吃饭', desc: '找个安静的地方慢慢吃。' },
      },
    ],
    SN: [
      {
        id: 'tb_q_sn_1', dim: 'SN', tag: '回忆初见',
        prompt: '和相处一年的男友聊起刚认识时的事，你最先想起什么？',
        optionA: { pole: 1, title: '这次相遇的意义', desc: '它怎样改变了你后来的生活。' },
        optionB: { pole: -1, title: '见面那一幕', desc: '他当时穿的衣服和周围的景色。' },
      },
      {
        id: 'tb_q_sn_2', dim: 'SN', tag: '第一次参观',
        prompt: '参观一个新开的摄影展，你最想先了解什么？',
        optionA: { pole: 1, title: '拍摄的想法', desc: '整组照片想说一个什么故事。' },
        optionB: { pole: -1, title: '拍摄的细节', desc: '其中一幅照片是在哪里拍的。' },
      },
      {
        id: 'tb_q_sn_3', dim: 'SN', tag: '学新东西',
        prompt: '老朋友邀你学做一款新饮品，哪种介绍更吸引你？',
        optionA: { pole: 1, title: '搭配的道理', desc: '几种味道为什么能搭在一起。' },
        optionB: { pole: -1, title: '实际的步骤', desc: '具体用哪些材料，按什么顺序加。' },
      },
    ],
    TF: [
      {
        id: 'tb_q_tf_1', dim: 'TF', tag: '试镜之后',
        prompt: '认识三年的好友没通过试镜，想找你诉苦，也想听改进建议。你会认真听，两句里你先说哪句？',
        optionA: { pole: 1, title: '先理清问题', desc: '“我陪你想想，哪一段最难发挥？”' },
        optionB: { pole: -1, title: '先说出感受', desc: '“练了那么久，这个结果挺让人泄气吧？”' },
      },
      {
        id: 'tb_q_tf_2', dim: 'TF', tag: '约会地点',
        prompt: '和交往一年的男友选周末见面的地方。两个都喜欢，预算差不多，你更看重哪一点？',
        optionA: { pole: 1, title: '路程合适', desc: '两个人往返花的时间更接近。' },
        optionB: { pole: -1, title: '共同回忆', desc: '那里对你们有特别的纪念意义。' },
      },
      {
        id: 'tb_q_tf_3', dim: 'TF', tag: '调整分工',
        prompt: '和同住半年的室友都想换家务，你更想先问什么？',
        optionA: { pole: 1, title: '工作量如何', desc: '“咱们各自花了多少时间？”' },
        optionB: { pole: -1, title: '大家的感受', desc: '“哪一件做起来最让你不舒服？”' },
      },
    ],
    JP: [
      {
        id: 'tb_q_jp_1', dim: 'JP', tag: '假日安排',
        prompt: '和交往一年的男友都有一整天假期，你更喜欢何时决定去哪儿？',
        optionA: { pole: 1, title: '前一天决定', desc: '前一晚一起定好想去的地方。' },
        optionB: { pole: -1, title: '当天决定', desc: '第二天见了面再看兴致。' },
      },
      {
        id: 'tb_q_jp_2', dim: 'JP', tag: '准备聚餐',
        prompt: '三位老朋友周末来家里吃饭，材料都备齐了。你喜欢怎么做菜？',
        optionA: { pole: 1, title: '先排顺序', desc: '开火前安排好各道菜的顺序。' },
        optionB: { pole: -1, title: '随手安排', desc: '做完一道再看接着做哪道。' },
      },
      {
        id: 'tb_q_jp_3', dim: 'JP', tag: '逛市集',
        prompt: '和刚认识一个月的朋友约好逛市集，几个区域都能逛完。你偏好怎么逛？',
        optionA: { pole: 1, title: '先看地图', desc: '进场时定好参观路线。' },
        optionB: { pole: -1, title: '边走边选', desc: '每到一个路口再选方向。' },
      },
    ],
    AO: [
      {
        id: 'tb_q_ao_1', dim: 'AO', tag: '发出邀请',
        prompt: '你约认识半年的男生看展，他已经答应了。你接下来的心情更像哪种？',
        optionA: { pole: 1, title: '选得合适', desc: '觉得邀请的说法合适，把心思放回手头的事。' },
        optionB: { pole: -1, title: '回味措辞', desc: '想想刚才换个说法会不会更自然。' },
      },
      {
        id: 'tb_q_ao_2', dim: 'AO', tag: '两张照片',
        prompt: '你从两张都喜欢的合照里选定一张要打印。哪种感受更像你？',
        optionA: { pole: 1, title: '就选这张', desc: '相信自己的选择，可以直接去打印。' },
        optionB: { pole: -1, title: '再看一眼', desc: '打印前还想把两张放在一起看一次。' },
      },
      {
        id: 'tb_q_ao_3', dim: 'AO', tag: '订下住处',
        prompt: '和交往两年的男友定好旅行住处，双方都满意。你更想怎么做？',
        optionA: { pole: 1, title: '按选择准备', desc: '相信这次选择，转去准备别的事。' },
        optionB: { pole: -1, title: '回头比较', desc: '再看看另一家当时吸引你的地方。' },
      },
    ],
    HC: [
      {
        id: 'tb_q_hc_1', dim: 'HC', tag: '重逢招呼',
        prompt: '和一位老朋友半年没见，在车站碰头时，你更自然的问候是什么？',
        optionA: { pole: 1, title: '直接表达', desc: '“见到你真开心，我可想你了！”' },
        optionB: { pole: -1, title: '含蓄表达', desc: '笑着拍拍他，说“好久不见”。' },
      },
      {
        id: 'tb_q_hc_2', dim: 'HC', tag: '收到关心',
        prompt: '交往一年的男友给你留了爱吃的晚饭。怎样感谢他更像你？',
        optionA: { pole: 1, title: '说出感动', desc: '“我好开心，你还记得我爱吃这个！”' },
        optionB: { pole: -1, title: '轻声道谢', desc: '微笑着说“谢谢，辛苦啦”。' },
      },
      {
        id: 'tb_q_hc_3', dim: 'HC', tag: '为他高兴',
        prompt: '相识两年的球友终于赢了第一场比赛，你很替他高兴。怎么表达更像你？',
        optionA: { pole: 1, title: '热烈祝贺', desc: '兴奋地说“太棒了！我都跟着开心！”' },
        optionB: { pole: -1, title: '简短祝贺', desc: '笑着和他击掌，说“打得好”。' },
      },
    ],
  },
};

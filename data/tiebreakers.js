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
        prompt: '跟三位老朋友愉快地聚了半天，大家还有一小时空闲。怎样休息更能让你恢复精力？',
        optionA: { pole: 1, title: '继续相处', desc: '再跟大家待一会儿。' },
        optionB: { pole: -1, title: '独自休息', desc: '留一段时间给自己。' },
      },
      {
        id: 'tb_g_ei_2', dim: 'EI', tag: '找个主意',
        prompt: '两位老同学约你一起想聚会主题。你怎样更容易有主意？',
        optionA: { pole: 1, title: '边聊边想', desc: '先聊起来，听到别人的想法再接着想。' },
        optionB: { pole: -1, title: '先想再聊', desc: '先自己想一想，再跟大家讨论。' },
      },
      {
        id: 'tb_g_ei_3', dim: 'EI', tag: '活动中场',
        prompt: '上完半天手工课，熟悉的同学也在。课间你怎样更放松？',
        optionA: { pole: 1, title: '找人聊聊', desc: '跟同学随意聊点什么。' },
        optionB: { pole: -1, title: '自己歇会儿', desc: '一个人安静一会儿。' },
      },
    ],
    SN: [
      {
        id: 'tb_g_sn_1', dim: 'SN', tag: '听一段经历',
        prompt: '老朋友讲起第一次搬家，你更好奇什么？',
        optionA: { pole: 1, title: '后来的变化', desc: '搬家给他的生活带来了什么变化。' },
        optionB: { pole: -1, title: '当时的情景', desc: '搬家那天具体发生了哪些事。' },
      },
      {
        id: 'tb_g_sn_2', dim: 'SN', tag: '学习方法',
        prompt: '老朋友教你做松软的面包，你想先了解什么？',
        optionA: { pole: 1, title: '先听原理', desc: '面包为什么会变得松软。' },
        optionB: { pole: -1, title: '先看做法', desc: '从和面到烤好，每一步怎么做。' },
      },
      {
        id: 'tb_g_sn_3', dim: 'SN', tag: '一张照片',
        prompt: '看到一张老街的照片，什么更容易吸引你？',
        optionA: { pole: 1, title: '想象中的生活', desc: '你猜当年住在这里的人怎么过日子。' },
        optionB: { pole: -1, title: '眼前的细节', desc: '照片里看得见的街景和店铺。' },
      },
    ],
    TF: [
      {
        id: 'tb_g_tf_1', dim: 'TF', tag: '求职碰壁',
        prompt: '认识三年的好友找工作接连碰壁，想诉苦也想听建议。两件事你都愿意陪他做，你会先做哪件？',
        optionA: { pole: 1, title: '先想办法', desc: '跟他一起想下次找工作可以怎么调整。' },
        optionB: { pole: -1, title: '先聊感受', desc: '听他说说这些天最让他难受的是什么。' },
      },
      {
        id: 'tb_g_tf_2', dim: 'TF', tag: '改期的请求',
        prompt: '四个老同学约好每月聚一次，这次轮到你定时间。一人临时要加班，改期后四人都能来，但另外两人得调整安排。你更看重什么？',
        optionA: { pole: 1, title: '保持原约定', desc: '大家都按原定时间做了安排，尽量少让人改计划。' },
        optionB: { pole: -1, title: '尽量聚齐', desc: '难得聚一回，尽量让加班的朋友也能参加。' },
      },
      {
        id: 'tb_g_tf_3', dim: 'TF', tag: '送别礼物',
        prompt: '共事三年的同事要离开。两份礼物价格一样，他都喜欢。你选礼物更看重哪一点？',
        optionA: { pole: 1, title: '实用', desc: '以后经常能用上。' },
        optionB: { pole: -1, title: '纪念意义', desc: '能让他想起大家一起工作的日子。' },
      },
    ],
    JP: [
      {
        id: 'tb_g_jp_1', dim: 'JP', tag: '约好见面',
        prompt: '和认识三年的好友约好周六出门，去哪儿都不用预约。你喜欢什么时候决定去处？',
        optionA: { pole: 1, title: '提前定', desc: '出门之前就商量好。' },
        optionB: { pole: -1, title: '见面再定', desc: '碰头后再看两个人的兴致。' },
      },
      {
        id: 'tb_g_jp_2', dim: 'JP', tag: '打理房间',
        prompt: '你有一下午整理房间，时间很充裕。你更喜欢怎样安排顺序？',
        optionA: { pole: 1, title: '先想好顺序', desc: '动手前想好先收拾哪里、再收拾哪里。' },
        optionB: { pole: -1, title: '边做边定', desc: '先做一处，再看接下来做什么顺手。' },
      },
      {
        id: 'tb_g_jp_3', dim: 'JP', tag: '自由时间',
        prompt: '明天有半天属于你，想做的事都不用提前准备。你更喜欢怎么安排？',
        optionA: { pole: 1, title: '提前安排', desc: '今天就想好明天主要做什么。' },
        optionB: { pole: -1, title: '留到明天', desc: '明天看心情再决定。' },
      },
    ],
    AO: [
      {
        id: 'tb_g_ao_1', dim: 'AO', tag: '挑好礼物',
        prompt: '给老朋友买礼物，两件都合适。你已经选好一件，付款前更接近哪种心情？',
        optionA: { pole: 1, title: '已经放心', desc: '相信自己挑得合适。' },
        optionB: { pole: -1, title: '还想比较', desc: '再比一比两件，我会更放心。' },
      },
      {
        id: 'tb_g_ao_2', dim: 'AO', tag: '刚才的谈话',
        prompt: '你跟一位普通同事解释了换班原因，对方说理解了。之后你对自己刚才的说法有什么感觉？',
        optionA: { pole: 1, title: '觉得合适', desc: '觉得自己把意思说明白了，心里踏实。' },
        optionB: { pole: -1, title: '还有点拿不准', desc: '还在想换种说法会不会更合适。' },
      },
      {
        id: 'tb_g_ao_3', dim: 'AO', tag: '选定方案',
        prompt: '两条路都能准时到。你刚选好一条，同行的老友说另一条也不错。你怎么看自己的选择？',
        optionA: { pole: 1, title: '仍有把握', desc: '依然觉得自己选得合适。' },
        optionB: { pole: -1, title: '有些动摇', desc: '开始觉得另一条或许更合适。' },
      },
    ],
    HC: [
      {
        id: 'tb_g_hc_1', dim: 'HC', tag: '表达感谢',
        prompt: '刚搬来的邻居帮你扶住了快倒的箱子。你很感激，平时怎么道谢更自然？',
        optionA: { pole: 1, title: '热情表达', desc: '让对方明显感受到你的感激。' },
        optionB: { pole: -1, title: '含蓄表达', desc: '表达了谢意，语气和平常差不多。' },
      },
      {
        id: 'tb_g_hc_2', dim: 'HC', tag: '迎接老友',
        prompt: '一年没见的好友来找你，你很开心。见面时，你的高兴会表现得有多明显？',
        optionA: { pole: 1, title: '一眼就看得出', desc: '一见面就流露出兴奋。' },
        optionB: { pole: -1, title: '比较含蓄', desc: '心里高兴，表现出来却和平时差不多。' },
      },
      {
        id: 'tb_g_hc_3', dim: 'HC', tag: '祝贺进步',
        prompt: '同组半年的同事终于解决了一个难题，你很替他高兴。你更习惯怎样祝贺他？',
        optionA: { pole: 1, title: '热烈祝贺', desc: '让他听出你也很兴奋。' },
        optionB: { pole: -1, title: '平静祝贺', desc: '用平常聊天的语气表达认可。' },
      },
    ],
  },

  gay: {
    EI: [
      {
        id: 'tb_q_ei_1', dim: 'EI', tag: '约会结束',
        prompt: '跟几个老友愉快地玩了一天。晚上大家都没安排，你怎样更能恢复精力？',
        optionA: { pole: 1, title: '继续相处', desc: '再和朋友们待一阵。' },
        optionB: { pole: -1, title: '独处一会儿', desc: '自己安静地歇一阵。' },
      },
      {
        id: 'tb_q_ei_2', dim: 'EI', tag: '旅行点子',
        prompt: '跟认识三年的两位朋友商量周末去哪儿玩。你怎样更容易想到好主意？',
        optionA: { pole: 1, title: '边聊边想', desc: '跟他们聊着聊着就有了主意。' },
        optionB: { pole: -1, title: '先想再聊', desc: '先自己琢磨，再跟他们交流。' },
      },
      {
        id: 'tb_q_ei_3', dim: 'EI', tag: '周末活动',
        prompt: '和熟悉的球友打了一上午球。午休时你怎样更放松？',
        optionA: { pole: 1, title: '一起休息', desc: '跟队友待在一起，随便聊聊。' },
        optionB: { pole: -1, title: '独自休息', desc: '给自己留一段独处的时间。' },
      },
    ],
    SN: [
      {
        id: 'tb_q_sn_1', dim: 'SN', tag: '回忆初见',
        prompt: '跟相识五年的好友聊起第一次见面，你的思绪更容易往哪里走？',
        optionA: { pole: 1, title: '后来的联系', desc: '想到那次相遇如何影响了后来的生活。' },
        optionB: { pole: -1, title: '当天的细节', desc: '想起当时看到或听到的具体细节。' },
      },
      {
        id: 'tb_q_sn_2', dim: 'SN', tag: '第一次参观',
        prompt: '第一次看一组旅行照片，你更好奇什么？',
        optionA: { pole: 1, title: '整体故事', desc: '拍照的人想通过这组照片讲什么。' },
        optionB: { pole: -1, title: '拍摄现场', desc: '这些地方当时是什么样子。' },
      },
      {
        id: 'tb_q_sn_3', dim: 'SN', tag: '学新东西',
        prompt: '老朋友教你调一杯新饮料，你想先听什么？',
        optionA: { pole: 1, title: '搭配原理', desc: '为什么这几种味道能搭在一起。' },
        optionB: { pole: -1, title: '具体做法', desc: '用什么材料，按什么顺序加。' },
      },
    ],
    TF: [
      {
        id: 'tb_q_tf_1', dim: 'TF', tag: '错过末班车',
        prompt: '相识五年的好友错过了末班车，已经在车站休息室坐下，不赶时间。他想诉苦也想听建议。你会先做什么？',
        optionA: { pole: 1, title: '先找办法', desc: '帮他看看还有哪些办法能回家。' },
        optionB: { pole: -1, title: '先聊心情', desc: '听他说说赶了一路还没赶上的郁闷。' },
      },
      {
        id: 'tb_q_tf_2', dim: 'TF', tag: '两家餐馆',
        prompt: '和交往一年的男友过纪念日。两家店价格、口味差不多，第一次约会的店远了半小时。你更看重什么？',
        optionA: { pole: 1, title: '方便往返', desc: '路上少花时间，能多待一会儿。' },
        optionB: { pole: -1, title: '共同回忆', desc: '回到第一次约会的地方，过得更有意义。' },
      },
      {
        id: 'tb_q_tf_3', dim: 'TF', tag: '分家务',
        prompt: '你和同住一年的室友都会做饭和洗碗。按喜好分，一个人每天会多忙十分钟。你更看重什么？',
        optionA: { pole: 1, title: '时间相当', desc: '尽量让两个人花的时间一样多。' },
        optionB: { pole: -1, title: '合乎心意', desc: '尽量让两个人都做自己喜欢的活。' },
      },
    ],
    JP: [
      {
        id: 'tb_q_jp_1', dim: 'JP', tag: '假日安排',
        prompt: '你和交往一年的男友都休假，去哪里都不用预约。你们什么时候决定去处更合你心意？',
        optionA: { pole: 1, title: '提前决定', desc: '放假前就一起选好。' },
        optionB: { pole: -1, title: '临时决定', desc: '放假当天再看心情。' },
      },
      {
        id: 'tb_q_jp_2', dim: 'JP', tag: '准备聚餐',
        prompt: '三位老朋友要来家里吃饭，食材备齐了，时间也够。你喜欢怎样安排做菜顺序？',
        optionA: { pole: 1, title: '心里先有数', desc: '开火前想好各道菜的顺序。' },
        optionB: { pole: -1, title: '做起来再看', desc: '做完一道再决定下一道。' },
      },
      {
        id: 'tb_q_jp_3', dim: 'JP', tag: '逛市集',
        prompt: '跟认识一个月的朋友逛市集，时间够逛完所有区域。你喜欢怎么走？',
        optionA: { pole: 1, title: '先选路线', desc: '进场时就想好大致顺序。' },
        optionB: { pole: -1, title: '边逛边选', desc: '看到哪里有意思就先去哪里。' },
      },
    ],
    AO: [
      {
        id: 'tb_q_ao_1', dim: 'AO', tag: '发出邀请',
        prompt: '你发消息约认识半年的男生看展，他答应了。你对刚才那条邀请还有什么想法？',
        optionA: { pole: 1, title: '说得挺好', desc: '觉得刚才的说法挺自然，心里踏实。' },
        optionB: { pole: -1, title: '再想想', desc: '还在琢磨换个说法会不会更自然。' },
      },
      {
        id: 'tb_q_ao_2', dim: 'AO', tag: '两张照片',
        prompt: '两张合照你都喜欢，已经选定一张要洗出来。下单前你更接近哪种心情？',
        optionA: { pole: 1, title: '已经放心', desc: '相信自己的眼光，觉得选好了。' },
        optionB: { pole: -1, title: '还想比较', desc: '再看一遍两张照片才更有把握。' },
      },
      {
        id: 'tb_q_ao_3', dim: 'AO', tag: '订下住处',
        prompt: '和交往两年的男友选好旅馆，两人都满意。朋友说另一家也很好。你怎么看刚才的选择？',
        optionA: { pole: 1, title: '依然满意', desc: '仍然觉得原先选的很合适。' },
        optionB: { pole: -1, title: '有些动摇', desc: '开始琢磨另一家会不会更好。' },
      },
    ],
    HC: [
      {
        id: 'tb_q_hc_1', dim: 'HC', tag: '重逢招呼',
        prompt: '和半年没见的老朋友在车站碰头，你很高兴。打招呼时这份高兴表现得有多明显？',
        optionA: { pole: 1, title: '直接流露', desc: '他一下就能看出你有多开心。' },
        optionB: { pole: -1, title: '比较含蓄', desc: '你心里高兴，打招呼却和平时差不多。' },
      },
      {
        id: 'tb_q_hc_2', dim: 'HC', tag: '收到关心',
        prompt: '交往一年的男友给你留了爱吃的晚饭，你很感动。你表达谢意时更接近哪种方式？',
        optionA: { pole: 1, title: '直接表达', desc: '把这份感动明明白白地说出来。' },
        optionB: { pole: -1, title: '含蓄表达', desc: '道谢时把这份感动藏在日常的话里。' },
      },
      {
        id: 'tb_q_hc_3', dim: 'HC', tag: '为他高兴',
        prompt: '相识两年的球友终于赢了第一场比赛，你很替他高兴。怎样祝贺他更自然？',
        optionA: { pole: 1, title: '热烈祝贺', desc: '表现出和他一样的兴奋。' },
        optionB: { pole: -1, title: '平静祝贺', desc: '用平常聊天的语气表达祝贺。' },
      },
    ],
  },
};

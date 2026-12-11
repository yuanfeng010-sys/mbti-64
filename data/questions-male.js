/**
 * 男性专属成人题包（v2.8.5）：24 题，全 adult，6 维度×正反向×每桶 2 题，仅 persona=male 并入
 */
window.MBTI_QUESTIONS_MALE = [
  { id: "male-ei-p1", dim: "EI", dir: 1, adult: true, tag: "状态不行直说", text: "喝多了或累瘫了、状态明显不行，你会直接跟她说今晚不行、改天补上，不硬撑也不躲着她。" },
  { id: "male-ei-p2", dim: "EI", dir: 1, adult: true, tag: "闺蜜评头论足", text: "她闺蜜当面拿你开玩笑、评头论足，你能笑着接话，顺势跟她们打成一片，不觉得被冒犯。" },
  { id: "male-ei-m1", dim: "EI", dir: -1, adult: true, tag: "太快也不吭声", text: "自己太快结束了，心里懊恼得不行，你却装作没事、赶紧转移话题，死活不主动提这茬。" },
  { id: "male-ei-m2", dim: "EI", dir: -1, adult: true, tag: "事后被追问就烦", text: "事后她追问你刚才感觉怎么样，你只想安静躺一会儿，她越追问你越烦，话越来越少。" },
  { id: "male-sn-p1", dim: "SN", dir: 1, adult: true, tag: "想象她更主动", text: "她总是被动等你推进，你忍不住想象要是她主动一点、放开一点，你们会带劲成什么样。" },
  { id: "male-sn-p2", dim: "SN", dir: 1, adult: true, tag: "她拿前任比较", text: "她随口拿你和前任比较，你脑子里已经把她和前任的画面演完了一遍，越想心里越堵。" },
  { id: "male-sn-m1", dim: "SN", dir: -1, adult: true, tag: "不跟片里比", text: "担心自己尺寸或持久度时，你只认她的真实反应，不拿片子里的标准跟自己较劲。" },
  { id: "male-sn-m2", dim: "SN", dir: -1, adult: true, tag: "面基照骗看真人", text: "相亲面基发现她照片修得太过，你只看真人相处时的实际感觉，落差太大就先降温观察。" },
  { id: "male-tf-p1", dim: "TF", dir: 1, adult: true, tag: "避孕不默认吃药", text: "避孕这事你主张算清：套的钱、药的副作用都摆明了分摊，不默认让她一个人吃药解决。" },
  { id: "male-tf-p2", dim: "TF", dir: 1, adult: true, tag: "她想无套也不行", text: "她说不用套更舒服、软磨硬泡，你的规矩不破，谈不拢今晚就停，不拿侥幸赌。" },
  { id: "male-tf-m1", dim: "TF", dir: -1, adult: true, tag: "她装高潮不拆穿", text: "你察觉她在装高潮配合你，心里先心疼她，怕伤她面子，你选择不拆穿、慢慢调整。" },
  { id: "male-tf-m2", dim: "TF", dir: -1, adult: true, tag: "姨妈期先照顾她", text: "她姨妈来了情绪低落，你先端热水、陪她说话，自己的欲望往后放，不在这个时候提要求。" },
  { id: "male-jp-p1", dim: "JP", dir: 1, adult: true, tag: "提前备好才安心", text: "约会前你会备好用品、订好地方，临场发现没准备，你宁愿改天也不想将就着来。" },
  { id: "male-jp-p2", dim: "JP", dir: 1, adult: true, tag: "发私密照先立规矩", text: "她要你发私密照，你先说清规矩：不露脸、不外传、看完就删，没谈拢你就不发。" },
  { id: "male-jp-m1", dim: "JP", dir: -1, adult: true, tag: "她临时起意更带劲", text: "她半夜临时起意想亲近，你的兴致说来就来，计划外的靠近反而比约好的更带劲。" },
  { id: "male-jp-m2", dim: "JP", dir: -1, adult: true, tag: "没套也先上车", text: "没备套但氛围已经到了，你容易先上车后补票，事后才开始后怕和补救。" },
  { id: "male-ao-p1", dim: "AO", dir: 1, adult: true, tag: "她收入比我高", text: "她收入明显比你高，你能坦然面对，该谁付谁付，不觉得在她面前没面子。" },
  { id: "male-ao-p2", dim: "AO", dir: 1, adult: true, tag: "查手机就摊牌", text: "发现她偷查你手机，你能干脆摊牌谈边界，谈不拢就重新考虑这段关系，不被拿捏。" },
  { id: "male-ao-m1", dim: "AO", dir: -1, adult: true, tag: "尺寸焦虑", text: "脱衣服前你总担心尺寸被她嫌弃，她稍微一停顿，你就紧张得状态都受影响。" },
  { id: "male-ao-m2", dim: "AO", dir: -1, adult: true, tag: "被嫌敷衍堵一晚", text: "她直说你前戏太敷衍，你嘴上不说什么，心里却堵了一整晚，反复想自己是不是不行。" },
  { id: "male-hc-p1", dim: "HC", dir: 1, adult: true, tag: "她没兴致就停下", text: "她没兴致或者喊疼，你会温柔停下来陪她聊天，不摆脸色，也不让她觉得扫了你的兴。" },
  { id: "male-hc-p2", dim: "HC", dir: 1, adult: true, tag: "事后抱她温存", text: "事后你喜欢抱着她聊聊刚才的感受，温存这一段对你来说和正事一样重要。" },
  { id: "male-hc-m1", dim: "HC", dir: -1, adult: true, tag: "她太冷淡就没劲", text: "她长期冷淡、像在完成任务，你的兴致很快凉透，宁愿不做也不想一个人唱独角戏。" },
  { id: "male-hc-m2", dim: "HC", dir: -1, adult: true, tag: "事后只想睡", text: "事后你只想倒头就睡，她想聊天你也提不起劲，温存对你来说可有可无。" },
];

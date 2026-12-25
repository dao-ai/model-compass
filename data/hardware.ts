import type { Hardware } from "@/lib/types";

/** 种子数据（data/hardware.json 是唯一真源） */
import raw from "./hardware.json";

/**
 * 这批智能硬件资料的统一核对月份。
 * 硬件不像模型有「版本号」，价格与进度以核对月份的公开信息为准，
 * 列表页、详情页与 sitemap 的 lastModified 共用这个值。
 */
export const hardwareVerifiedAt = "2026-12";

export const hardware = raw as unknown as Hardware[];

export const hardwareCategoryLabels: Record<Hardware["category"], string> = {
  humanoid: "人形机器人",
  quadruped: "四足机器狗",
  robotaxi: "自动驾驶",
  bci: "脑机接口",
  glasses: "AI / AR 眼镜",
  drone: "无人机",
  exoskeleton: "外骨骼",
  service: "服务与陪伴机器人",
  dexterity: "灵巧手与机械臂",
  wearable: "AI 随身硬件",
  logistics: "物流与仓储机器人",
  medical: "医疗手术机器人",
  agri: "农业与特种机器人",
  home: "家用清洁机器人",
  industrial: "工业机器人",
  airlogistics: "低空物流",
  inspection: "巡检运维",
  firefighting: "消防应急",
  uavinfra: "低空基础设施",
  print3d: "3D 打印",
  "3dscan": "3D 扫描",
};

/** 分类的一句话说明，列表页与首页共用，避免读者对着分类名猜 */
export const hardwareCategoryNotes: Record<Hardware["category"], string> = {
  humanoid: "双足或轮式的人形本体，看自由度、负载与交付量",
  quadruped: "机器狗，从万元级玩具到工业巡检的工作机",
  robotaxi: "无人驾驶出租车与载人无人车，看城市、车队与里程",
  bci: "脑机接口，区分植入式与非植入式、临床还是已上市",
  glasses: "AI / AR 眼镜，看显示方案与能不能天天戴",
  drone: "航拍与行业无人机，看重量、影像与避障",
  exoskeleton: "外骨骼，看助力方式、重量与按次还是买断",
  service: "陪伴、家用与桌面服务机器人，看留存和交付，不看参数堆料",
  dexterity: "灵巧手与机械臂，看自由度、负载与单手成本",
  wearable: "AI 随身硬件，看是不是真能被天天戴出门",
  logistics: "货架到人、料箱与托盘自动化，看单仓吞吐和海外订单",
  medical: "骨科、腔镜与单孔，看装机量、手术例数与耗材收入",
  agri: "天上飞的植保机、地里跑的智驾农机与轮足巡检机，看替代了哪一段人工作业",
  home: "扫地、洗地、割草与泳池，已经在拼单价、份额和出海",
  industrial: "六轴、SCARA 与半导体机械手，看国产替代走到了哪一步",
  airlogistics: "天上的外卖与跨城快件，看航线数、单量和出海开到了哪",
  inspection: "变电站、隧道与厂区的巡检替人，看精度、续航和替代了哪班岗",
  firefighting: "火场里替人往前冲的那一档，看防爆等级、射程和单台下限价",
  uavinfra: "无人机机巢、起降点与地面站，决定「无人值守」是不是真的无人",
  print3d: "把模型变成实物：看成型尺寸、能上几色、要不要自己调平",
  "3dscan": "反过来把实物变成模型：精度看单帧误差，范围看最小和最大能扫多大",
};

export const hardwareCategoryOptions = Object.entries(hardwareCategoryLabels).map(
  ([value, label]) => ({ value: value as Hardware["category"], label }),
);

export const hardwareStatusLabels: Record<Hardware["status"], string> = {
  mass: "量产在售",
  pilot: "试点 / 小批量",
  preorder: "发布待交付",
  research: "临床 / 研究",
  archived: "已停售 / 搁置",
};

export const hardwareStatusOptions = Object.entries(hardwareStatusLabels).map(
  ([value, label]) => ({ value: value as Hardware["status"], label }),
);


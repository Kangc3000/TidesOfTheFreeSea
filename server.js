"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/server/index.ts
var import_express = __toESM(require("express"));
var import_app = require("firebase-admin/app");
var import_auth = require("firebase-admin/auth");
var import_firestore = require("firebase-admin/firestore");
var import_node_fs = __toESM(require("node:fs"));
var import_node_http = __toESM(require("node:http"));
var import_node_path = __toESM(require("node:path"));
var import_ws = require("ws");

// src/shared/fantatopiaMap.ts
var MAP_COLS = 60;
var MAP_ROWS = 50;
var MAP_CELL_SIZE = 360;
var MAP_WORLD_WIDTH = MAP_COLS * MAP_CELL_SIZE;
var MAP_WORLD_HEIGHT = MAP_ROWS * MAP_CELL_SIZE;
var MAP_HALF_X = MAP_WORLD_WIDTH / 2;
var MAP_HALF_Z = MAP_WORLD_HEIGHT / 2;
var FANTATOPIA_LAND_GRID = [
  ".......................#########...............####..#######",
  "..........................####................#####..#######",
  "..............................................###....#######",
  ".#....####...................................##......#######",
  ".....######..................................#......########",
  "....########........................................########",
  "...###....###.....................................##########",
  "..####.........................................#############",
  "..###........................................###############",
  "..##........................................################",
  "..##.......................................#################",
  "..##..#......................#.............#################",
  "...##.....................................##################",
  ".#.###......#............................###################",
  "....##....###............................###################",
  ".##....#####.............................###################",
  "..##..#####..............................###################",
  ".....#####...............................###################",
  "......###................................###################",
  ".......................#...#.............###################",
  "..........................##.#...........###################",
  "....................#....###.##..........###################",
  "........................####.###.........####..#############",
  "........................##...............##....#############",
  ".......................###.#.###..............##############",
  ".........................#...###.............###############",
  "..........................##.##.............################",
  ".......................#.###.##.............################",
  ".........................###.##...........#...##############",
  "..........................#..#............#...##############",
  "..........................................#...##############",
  "........................#.....................##############",
  "......................#.....................#..#############",
  "........##..................................#..#############",
  ".......####.................................##.#############",
  "......#####.................................##.#############",
  ".....######..................................#.#############",
  ".....#####.....................................####.########",
  "....######......................................##..########",
  "....#####...#...................................##...#######",
  "...######..##.................................#.##.....#####",
  "..######...##...................................##.....#####",
  "..######..###...................................##..#..#####",
  "..######...##.........................#..........#..########",
  "..######...#........................................########",
  "...####.............................................########",
  "....##........................................#....#########",
  "....#.........................................###..#########",
  "..............................................##############",
  "..............................................##############"
];
function gridToWorldX(col) {
  return (col + 0.5) * MAP_CELL_SIZE - MAP_HALF_X;
}
function gridToWorldZ(row) {
  return (row + 0.5) * MAP_CELL_SIZE - MAP_HALF_Z;
}
function worldToGridCol(x) {
  return Math.floor((x + MAP_HALF_X) / MAP_CELL_SIZE);
}
function worldToGridRow(z) {
  return Math.floor((z + MAP_HALF_Z) / MAP_CELL_SIZE);
}
function isLandCell(col, row) {
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
  return FANTATOPIA_LAND_GRID[row].charCodeAt(col) === 35;
}
function isLandWorld(x, z) {
  return isLandCell(worldToGridCol(x), worldToGridRow(z));
}
var COAST_COLLISION_RADIUS = 64;
function resolveLandCollision(x, z, radius = COAST_COLLISION_RADIUS) {
  let nx = x;
  let nz = z;
  let collided = false;
  const minC = Math.max(0, worldToGridCol(nx - radius) - 1);
  const maxC = Math.min(MAP_COLS - 1, worldToGridCol(nx + radius) + 1);
  const minR = Math.max(0, worldToGridRow(nz - radius) - 1);
  const maxR = Math.min(MAP_ROWS - 1, worldToGridRow(nz + radius) + 1);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (!isLandCell(c, r)) continue;
      const cellMinX = c * MAP_CELL_SIZE - MAP_HALF_X;
      const cellMaxX = cellMinX + MAP_CELL_SIZE;
      const cellMinZ = r * MAP_CELL_SIZE - MAP_HALF_Z;
      const cellMaxZ = cellMinZ + MAP_CELL_SIZE;
      const closestX = Math.max(cellMinX, Math.min(nx, cellMaxX));
      const closestZ = Math.max(cellMinZ, Math.min(nz, cellMaxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 1e-4) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          nx += dx / dist * push;
          nz += dz / dist * push;
        } else {
          const penLeft = nx - cellMinX;
          const penRight = cellMaxX - nx;
          const penTop = nz - cellMinZ;
          const penBottom = cellMaxZ - nz;
          const m = Math.min(penLeft, penRight, penTop, penBottom);
          if (m === penLeft) nx = cellMinX - radius;
          else if (m === penRight) nx = cellMaxX + radius;
          else if (m === penTop) nz = cellMinZ - radius;
          else nz = cellMaxZ + radius;
        }
      }
    }
  }
  return { x: nx, z: nz, collided };
}

// src/shared/officersData.ts
var OFFICER_LIST = [
  // =========================================================================
  // 1. JINDING ISLAND (金鼎島 · republic) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "xu_manman",
    rarity: "regular",
    icon: "\u{1F4E6}",
    homePortId: "jinding",
    kingdom: "republic",
    cost: 140,
    name: { "zh-TW": "\u8A31\u6EFF\u6EFF", "zh-CN": "\u8BB8\u6EE1\u6EE1", en: "Xu Manman" },
    title: { "zh-TW": "\u91D1\u9F0E\u78BC\u982D\u8A18\u5E33\u54E1", "zh-CN": "\u91D1\u9F0E\u7801\u5934\u8BB0\u8D26\u5458", en: "Jinding Wharf Tally Clerk" },
    role: { "zh-TW": "\u8CA8\u68E7\u7406\u8CA8\u30FB\u898B\u7FD2\u526F\u5B98", "zh-CN": "\u8D27\u6808\u7406\u8D27\u30FB\u89C1\u4E60\u526F\u5B98", en: "Cargo Tally Quartermaster" },
    quote: {
      "zh-TW": "\u300C\u6BCF\u4E00\u7BB1\u6D77\u9E7D\u64FA\u653E\u5F97\u56B4\u7D72\u5408\u7E2B\uFF0C\u8239\u8259\u81EA\u7136\u80FD\u591A\u585E\u9032\u5E7E\u888B\u597D\u8CA8\uFF01\u300D",
      "zh-CN": "\u300C\u6BCF\u4E00\u7BB1\u6D77\u76D0\u6446\u653E\u5F97\u4E25\u4E1D\u5408\u7F1D\uFF0C\u8239\u8231\u81EA\u7136\u80FD\u591A\u585E\u8FDB\u51E0\u888B\u597D\u8D27\uFF01\u300D",
      en: '"Pack every salt crate flush against the ribs, and the hold always finds room for more!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +7%\u30FB\u8CA8\u8259 +3",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +7%\u30FB\u8D27\u8231 +3",
      en: "+7% Trade Sell Price \xB7 +3 Cargo Hold"
    },
    tradeSellBonus: 0.07,
    holdBonus: 3
  },
  {
    id: "lin_qingshan",
    rarity: "rare",
    icon: "\u{1F9EE}",
    homePortId: "jinding",
    kingdom: "republic",
    cost: 180,
    name: {
      "zh-TW": "\u6797\u9752\u5C71",
      "zh-CN": "\u6797\u9752\u5C71",
      en: "Lin Qingshan"
    },
    title: {
      "zh-TW": "\u91D1\u9F0E\u7B97\u8056",
      "zh-CN": "\u91D1\u9F0E\u7B97\u5723",
      en: "Abacus Sage of Jinding"
    },
    role: {
      "zh-TW": "\u9996\u5E2D\u5927\u638C\u6AC3\u30FB\u5546\u904B\u526F\u5B98",
      "zh-CN": "\u9996\u5E2D\u5927\u638C\u67DC\u30FB\u5546\u8FD0\u526F\u5B98",
      en: "Chief Purser & Trade Quartermaster"
    },
    quote: {
      "zh-TW": "\u300C\u7B97\u76E4\u4E00\u97FF\uFF0C\u842C\u6D0B\u9280\u9322\u7686\u5165\u8259\uFF1B\u8259\u5BB9\u591A\u4E00\u5BF8\uFF0C\u5229\u6F64\u7FFB\u4E09\u756A\u3002\u300D",
      "zh-CN": "\u300C\u7B97\u76D8\u4E00\u54CD\uFF0C\u4E07\u6D0B\u94F6\u94B1\u7686\u5165\u8231\uFF1B\u8231\u5BB9\u591A\u4E00\u5BF8\uFF0C\u5229\u6DA6\u7FFB\u4E09\u756A\u3002\u300D",
      en: '"When the abacus clicks, the silver of the Myriad Sea flows aboard\u2014every extra crate is threefold profit."'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +15%\u30FB\u8CA8\u8259 +6",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +15%\u30FB\u8D27\u8231 +6",
      en: "+15% Trade Sell Price \xB7 +6 Cargo Hold"
    },
    tradeSellBonus: 0.15,
    holdBonus: 6
  },
  {
    id: "bai_yutang",
    rarity: "rare",
    icon: "\u2696\uFE0F",
    homePortId: "jinding",
    kingdom: "republic",
    cost: 310,
    name: { "zh-TW": "\u767D\u7389\u5802", "zh-CN": "\u767D\u7389\u5802", en: "Bai Yutang" },
    title: { "zh-TW": "\u56DB\u6D77\u7968\u865F\u5C11\u6771", "zh-CN": "\u56DB\u6D77\u7968\u53F7\u5C11\u4E1C", en: "Four-Seas Remittance Scion" },
    role: { "zh-TW": "\u5FEB\u822A\u62BC\u532F\u30FB\u5546\u52D9\u526F\u5B98", "zh-CN": "\u5FEB\u822A\u62BC\u6C47\u30FB\u5546\u52A1\u526F\u5B98", en: "Express Bullion Factor" },
    quote: {
      "zh-TW": "\u300C\u9280\u7968\u8981\u6BD4\u6F6E\u6C34\u8DD1\u5F97\u5FEB\uFF0C\u54EA\u88E1\u884C\u60C5\u8D77\u98A8\uFF0C\u6211\u5011\u7684\u8239\u982D\u4FBF\u6307\u5411\u54EA\u88E1\u3002\u300D",
      "zh-CN": "\u300C\u94F6\u7968\u8981\u6BD4\u6F6E\u6C34\u8DD1\u5F97\u5FEB\uFF0C\u54EA\u91CC\u884C\u60C5\u8D77\u98CE\uFF0C\u6211\u4EEC\u7684\u8239\u5934\u4FBF\u6307\u5411\u54EA\u91CC\u3002\u300D",
      en: '"Bank drafts must outrun the tide\u2014wherever prices surge, our bow points first."'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +12%\u30FB\u822A\u901F +10%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +12%\u30FB\u822A\u901F +10%",
      en: "+12% Trade Sell Price \xB7 +10% Sailing Speed"
    },
    tradeSellBonus: 0.12,
    speedBonus: 0.1
  },
  {
    id: "qian_wanli",
    rarity: "super",
    icon: "\u{1FA99}",
    homePortId: "jinding",
    kingdom: "republic",
    cost: 520,
    unlockReq: {
      kind: "quest_done",
      questId: "q_silk_jinding",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u9806\u5929\u9326\u7DDE\u904B\u92B7\u91D1\u9F0E\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u987A\u5929\u9526\u7F0E\u8FD0\u9500\u91D1\u9F0E\u300B",
        en: 'Complete Quest "Shuntian Silk Bolts to Jinding"'
      }
    },
    name: { "zh-TW": "\u9322\u842C\u91CC", "zh-CN": "\u94B1\u4E07\u91CC", en: "Qian Wanli" },
    title: { "zh-TW": "\u91D1\u9F0E\u7D72\u7DA2\u5927\u73ED", "zh-CN": "\u91D1\u9F0E\u4E1D\u7EF8\u5927\u73ED", en: "Grand Silk Comprador of Jinding" },
    role: { "zh-TW": "\u842C\u6D0B\u5546\u76DF\u7406\u4E8B\u30FB\u8CA1\u904B\u526F\u5B98", "zh-CN": "\u4E07\u6D0B\u5546\u76DF\u7406\u4E8B\u30FB\u8D22\u8FD0\u526F\u5B98", en: "Myriad Sea Syndicate Director" },
    quote: {
      "zh-TW": "\u300C\u80FD\u628A\u9806\u5929\u9326\u7DDE\u6E96\u6642\u9001\u62B5\u91D1\u9F0E\u7684\u8239\u9577\uFF0C\u624D\u914D\u8207\u6211\u5171\u57F7\u842C\u6D0B\u5546\u5370\u3002\u300D",
      "zh-CN": "\u300C\u80FD\u628A\u987A\u5929\u9526\u7F0E\u51C6\u65F6\u9001\u62B5\u91D1\u9F0E\u7684\u8239\u957F\uFF0C\u624D\u914D\u4E0E\u6211\u5171\u6267\u4E07\u6D0B\u5546\u5370\u3002\u300D",
      en: '"Only a captain who delivers Shuntian silk to Jinding on schedule deserves to share the syndicate seal."'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +20%\u30FB\u8CA8\u8259 +10",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +20%\u30FB\u8D27\u8231 +10",
      en: "+20% Trade Sell Price \xB7 +10 Cargo Hold"
    },
    tradeSellBonus: 0.2,
    holdBonus: 10
  },
  {
    id: "jin_wuyou",
    rarity: "legendary",
    icon: "\u{1F451}",
    homePortId: "jinding",
    kingdom: "republic",
    cost: 880,
    unlockReq: {
      kind: "total_invest",
      minLevels: 5,
      label: {
        "zh-TW": "\u56DB\u6D77\u6E2F\u53E3\u7D2F\u8A08\u6295\u8CC7\u9054 5 \u7D1A",
        "zh-CN": "\u56DB\u6D77\u6E2F\u53E3\u7D2F\u8BA1\u6295\u8D44\u8FBE 5 \u7EA7",
        en: "Reach 5 Total Port Investment Levels"
      }
    },
    name: { "zh-TW": "\u91D1\u7121\u6182", "zh-CN": "\u91D1\u65E0\u5FE7", en: "Jin Wuyou" },
    title: { "zh-TW": "\u9322\u80FD\u901A\u795E\u30FB\u842C\u6D0B\u5927\u8CA1\u95A5", "zh-CN": "\u94B1\u80FD\u901A\u795E\u30FB\u4E07\u6D0B\u5927\u8D22\u9600", en: "Sovereign Magnate of the Golden Tripod" },
    role: { "zh-TW": "\u5546\u696D\u5171\u548C\u5143\u8001\u30FB\u50B3\u5947\u526F\u5B98", "zh-CN": "\u5546\u4E1A\u5171\u548C\u5143\u8001\u30FB\u4F20\u5947\u526F\u5B98", en: "Merchant Republic Arch-Consul" },
    quote: {
      "zh-TW": "\u300C\u7576\u56DB\u6D77\u4E94\u6E2F\u7686\u6709\u4F60\u7684\u5546\u865F\u71C8\u706B\uFF0C\u842C\u6D0B\u98A8\u6D6A\u4E5F\u6703\u70BA\u91D1\u9F0E\u8B93\u9053\uFF01\u300D",
      "zh-CN": "\u300C\u5F53\u56DB\u6D77\u4E94\u6E2F\u7686\u6709\u4F60\u7684\u5546\u53F7\u706F\u706B\uFF0C\u4E07\u6D0B\u98CE\u6D6A\u4E5F\u4F1A\u4E3A\u91D1\u9F0E\u8BA9\u9053\uFF01\u300D",
      en: '"When your guild lanterns glow across five harbors, even the gales of the Myriad Sea bow to Jinding!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +28%\u30FB\u8CA8\u8259 +14\u30FB\u6253\u6488\u52AB\u63A0 +22%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +28%\u30FB\u8D27\u8231 +14\u30FB\u6253\u635E\u52AB\u63A0 +22%",
      en: "+28% Trade Sell Price \xB7 +14 Cargo Hold \xB7 +22% Plunder"
    },
    tradeSellBonus: 0.28,
    holdBonus: 14,
    plunderBonus: 0.22
  },
  // =========================================================================
  // 2. QINGZHOU CITY (青州城 · shuntian) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "zhao_xiaohe",
    rarity: "regular",
    icon: "\u{1F3AF}",
    homePortId: "qingzhou",
    kingdom: "shuntian",
    cost: 150,
    name: { "zh-TW": "\u8D99\u5C0F\u6CB3", "zh-CN": "\u8D75\u5C0F\u6CB3", en: "Zhao Xiaohe" },
    title: { "zh-TW": "\u9752\u5DDE\u6C34\u5E2B\u7832\u624B", "zh-CN": "\u9752\u5DDE\u6C34\u5E08\u70AE\u624B", en: "Qingzhou Fleet Gunner" },
    role: { "zh-TW": "\u8237\u5074\u6E2C\u8DDD\u30FB\u7832\u8853\u898B\u7FD2", "zh-CN": "\u8237\u4FA7\u6D4B\u8DDD\u30FB\u70AE\u672F\u89C1\u4E60", en: "Broadside Rangefinder" },
    quote: {
      "zh-TW": "\u300C\u9806\u5929\u706B\u7832\u8B1B\u7A76\u4E09\u9EDE\u4E00\u7DDA\uFF0C\u6D6A\u9AD8\u4E09\u5C3A\u7167\u6A23\u8F5F\u788E\u6575\u8266\u6845\u687F\uFF01\u300D",
      "zh-CN": "\u300C\u987A\u5929\u706B\u70AE\u8BB2\u7A76\u4E09\u70B9\u4E00\u7EBF\uFF0C\u6D6A\u9AD8\u4E09\u5C3A\u7167\u6837\u8F70\u788E\u654C\u8230\u6845\u6746\uFF01\u300D",
      en: '"Shuntian gunnery is all about rhythm\u2014even in a three-foot swell we snap enemy masts clean!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +8%\u30FB\u88DD\u586B\u901F\u5EA6 +6%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +8%\u30FB\u88C5\u586B\u901F\u5EA6 +6%",
      en: "+8% Cannon Damage \xB7 +6% Reload Speed"
    },
    cannonDmgBonus: 0.08,
    reloadBonus: 0.06
  },
  {
    id: "shen_canglan",
    rarity: "rare",
    icon: "\u2694\uFE0F",
    homePortId: "qingzhou",
    kingdom: "shuntian",
    cost: 320,
    name: {
      "zh-TW": "\u6C88\u6EC4\u703E",
      "zh-CN": "\u6C88\u6CA7\u6F9C",
      en: "Shen Canglan"
    },
    title: {
      "zh-TW": "\u9806\u5929\u5B9A\u6D77\u6821\u5C09",
      "zh-CN": "\u987A\u5929\u5B9A\u6D77\u6821\u5C09",
      en: "Shuntian Sea-Calming Commandant"
    },
    role: {
      "zh-TW": "\u6C34\u5E2B\u7832\u8853\u6559\u982D\u30FB\u706B\u7832\u526F\u5B98",
      "zh-CN": "\u6C34\u5E08\u70AE\u672F\u6559\u5934\u30FB\u706B\u70AE\u526F\u5B98",
      en: "Imperial Gunnery Master"
    },
    quote: {
      "zh-TW": "\u300C\u9752\u5DDE\u6C34\u5E2B\u7684\u9F4A\u5C04\u6C92\u6709\u7B2C\u4E8C\u8F2A\u6A5F\u6703\u2014\u2014\u88DD\u85E5\u8981\u5FEB\uFF0C\u7832\u53E3\u8981\u7A69\uFF01\u300D",
      "zh-CN": "\u300C\u9752\u5DDE\u6C34\u5E08\u7684\u9F50\u5C04\u6CA1\u6709\u7B2C\u4E8C\u8F6E\u673A\u4F1A\u2014\u2014\u88C5\u836F\u8981\u5FEB\uFF0C\u70AE\u53E3\u8981\u7A33\uFF01\u300D",
      en: '"A Shuntian broadside leaves no second chance\u2014load swift, sight true, and shatter the waves!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +14%\u30FB\u88DD\u586B\u901F\u5EA6 +12%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +14%\u30FB\u88C5\u586B\u901F\u5EA6 +12%",
      en: "+14% Cannon Damage \xB7 +12% Reload Speed"
    },
    cannonDmgBonus: 0.14,
    reloadBonus: 0.12
  },
  {
    id: "liu_qingfeng",
    rarity: "rare",
    icon: "\u{1F4DC}",
    homePortId: "qingzhou",
    kingdom: "shuntian",
    cost: 330,
    name: { "zh-TW": "\u67F3\u9752\u92D2", "zh-CN": "\u67F3\u9752\u950B", en: "Liu Qingfeng" },
    title: { "zh-TW": "\u9752\u5DDE\u9E7D\u904B\u62BC\u53F8", "zh-CN": "\u9752\u5DDE\u76D0\u8FD0\u62BC\u53F8", en: "Qingzhou Salt-Convoy Marshal" },
    role: { "zh-TW": "\u5B98\u8239\u8B77\u822A\u30FB\u9632\u79A6\u526F\u5B98", "zh-CN": "\u5B98\u8239\u62A4\u822A\u30FB\u9632\u5FA1\u526F\u5B98", en: "Imperial Convoy Warden" },
    quote: {
      "zh-TW": "\u300C\u798F\u8239\u9694\u8259\u5BC6\u5982\u8702\u5DE2\uFF0C\u6709\u6211\u5728\u7532\u677F\u8ABF\u5EA6\uFF0C\u534A\u6EF4\u6D77\u6C34\u4E5F\u5225\u60F3\u6EF2\u9032\u5E95\u8259\u3002\u300D",
      "zh-CN": "\u300C\u798F\u8239\u9694\u8231\u5BC6\u5982\u8702\u5DE2\uFF0C\u6709\u6211\u5728\u7532\u677F\u8C03\u5EA6\uFF0C\u534A\u6EF4\u6D77\u6C34\u4E5F\u522B\u60F3\u6E17\u8FDB\u5E95\u8231\u3002\u300D",
      en: '"With watertight bulkheads under my command, not a drop of brine will breach the bilge."'
    },
    perkLabel: {
      "zh-TW": "\u6E1B\u50B7 +11%\u30FB\u6436\u4FEE\u56DE\u5FA9 +16%",
      "zh-CN": "\u51CF\u4F24 +11%\u30FB\u62A2\u4FEE\u56DE\u590D +16%",
      en: "+11% Damage Reduction \xB7 +16% Brace Heal"
    },
    dmgReduction: 0.11,
    braceHealBonus: 0.16
  },
  {
    id: "lu_zhanbo",
    rarity: "super",
    icon: "\u{1F531}",
    homePortId: "qingzhou",
    kingdom: "shuntian",
    cost: 540,
    unlockReq: {
      kind: "quest_done",
      questId: "q_salt_qingzhou",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u91D1\u9F0E\u6D77\u9E7D\u8F38\u5F80\u9752\u5DDE\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u91D1\u9F0E\u6D77\u76D0\u8F93\u5F80\u9752\u5DDE\u300B",
        en: 'Complete Quest "Jinding Sea Salt for Qingzhou"'
      }
    },
    name: { "zh-TW": "\u9678\u65AC\u6CE2", "zh-CN": "\u9646\u65A9\u6CE2", en: "Lu Zhanbo" },
    title: { "zh-TW": "\u9806\u5929\u9E7D\u9435\u63D0\u8209", "zh-CN": "\u987A\u5929\u76D0\u94C1\u63D0\u4E3E", en: "Shuntian Salt & Iron Commissioner" },
    role: { "zh-TW": "\u5DE1\u6D77\u8266\u968A\u526F\u7763\u30FB\u91CD\u7832\u526F\u5B98", "zh-CN": "\u5DE1\u6D77\u8230\u961F\u526F\u7763\u30FB\u91CD\u70AE\u526F\u5B98", en: "Vice-Admiral of the Coastal Patrol" },
    quote: {
      "zh-TW": "\u300C\u9E7D\u904B\u4E0D\u65B7\uFF0C\u8ECD\u7CE7\u81EA\u8DB3\uFF01\u4ECA\u65E5\u8D77\uFF0C\u9806\u5929\u91CD\u7832\u8207\u4F60\u540C\u822A\u842C\u6D0B\u3002\u300D",
      "zh-CN": "\u300C\u76D0\u8FD0\u4E0D\u65AD\uFF0C\u519B\u7CAE\u81EA\u8DB3\uFF01\u4ECA\u65E5\u8D77\uFF0C\u987A\u5929\u91CD\u70AE\u4E0E\u4F60\u540C\u822A\u4E07\u6D0B\u3002\u300D",
      en: '"While the salt flows, our fleets never falter! From this day, Shuntian heavy ordnance sails with you."'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +19%\u30FB\u6E1B\u50B7 +15%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +19%\u30FB\u51CF\u4F24 +15%",
      en: "+19% Cannon Damage \xB7 +15% Damage Reduction"
    },
    cannonDmgBonus: 0.19,
    dmgReduction: 0.15
  },
  {
    id: "li_qinglian",
    rarity: "legendary",
    icon: "\u26A1",
    homePortId: "qingzhou",
    kingdom: "shuntian",
    cost: 920,
    unlockReq: {
      kind: "story_done",
      storyId: "shushan_blade",
      label: {
        "zh-TW": "\u5B8C\u6210\u4E3B\u7DDA\u300A\u528D\u6F6E\u9CF4\u6DF5\u30FB\u8700\u5C71\u554F\u528D\u9304\u300B",
        "zh-CN": "\u5B8C\u6210\u4E3B\u7EBF\u300A\u5251\u6F6E\u9E23\u6E0A\u30FB\u8700\u5C71\u95EE\u5251\u5F55\u300B",
        en: 'Complete Story "Chronicle of Singing Blades \u2014 Mount Shu"'
      }
    },
    name: { "zh-TW": "\u674E\u9752\u84EE", "zh-CN": "\u674E\u9752\u83B2", en: "Li Qinglian" },
    title: { "zh-TW": "\u8700\u5C71\u528D\u6D77\u5927\u9577\u8001", "zh-CN": "\u8700\u5C71\u5251\u6D77\u5927\u957F\u8001", en: "Grand Sword-Elder of Mount Shu" },
    role: { "zh-TW": "\u5FA1\u528D\u7834\u6D6A\u30FB\u50B3\u5947\u528D\u5C0A", "zh-CN": "\u5FA1\u5251\u7834\u6D6A\u30FB\u4F20\u5947\u5251\u5C0A", en: "Legendary Sword-Sea Sovereign" },
    quote: {
      "zh-TW": "\u300C\u65E2\u5DF2\u554F\u528D\u8700\u5C71\uFF0C\u4FBF\u96A8\u6211\u4EE5\u96F7\u528D\u65AC\u88C2\u6771\u6D77\u72C2\u6FE4\uFF0C\u4EE4\u8AF8\u5996\u805E\u98A8\u55AA\u81BD\uFF01\u300D",
      "zh-CN": "\u300C\u65E2\u5DF2\u95EE\u5251\u8700\u5C71\uFF0C\u4FBF\u968F\u6211\u4EE5\u96F7\u5251\u65A9\u88C2\u4E1C\u6D77\u72C2\u6D9B\uFF0C\u4EE4\u8BF8\u5996\u95FB\u98CE\u4E27\u80C6\uFF01\u300D",
      en: '"You have answered Mount Shu\u2019s trial\u2014now let thunder-forged blades cleave the Eastern Sea!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +26%\u30FB\u7D55\u5B78\u51B7\u537B -26%\u30FB\u5C0D\u5996\u9996\u9818\u50B7\u5BB3 +22%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +26%\u30FB\u7EDD\u5B66\u51B7\u5374 -26%\u30FB\u5BF9\u5996\u9996\u9886\u4F24\u5BB3 +22%",
      en: "+26% Cannon Damage \xB7 -26% Skill CD \xB7 +22% Boss/Demon Dmg"
    },
    cannonDmgBonus: 0.26,
    skillCdBonus: 0.26,
    bossDmgBonus: 0.22
  },
  // =========================================================================
  // 3. TSUKIKYO (月京 · moonrise) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "satou_haru",
    rarity: "regular",
    icon: "\u{1F390}",
    homePortId: "tsukikyo",
    kingdom: "moonrise",
    cost: 150,
    name: { "zh-TW": "\u4F50\u85E4\u6625", "zh-CN": "\u4F50\u85E4\u6625", en: "Sato Haru" },
    title: { "zh-TW": "\u6AFB\u6E2F\u6E2C\u98A8\u624B", "zh-CN": "\u6A31\u6E2F\u6D4B\u98CE\u624B", en: "Sakura-Harbor Windwatcher" },
    role: { "zh-TW": "\u98A8\u5E06\u8ABF\u6821\u30FB\u822A\u6D77\u898B\u7FD2", "zh-CN": "\u98CE\u5E06\u8C03\u6821\u30FB\u822A\u6D77\u89C1\u4E60", en: "Apprentice Sail Trimmer" },
    quote: {
      "zh-TW": "\u300C\u807D\u898B\u98A8\u9234\u6025\u97FF\u4E86\u55CE\uFF1F\u90A3\u662F\u9806\u98A8\u5C07\u81F3\u7684\u6697\u865F\uFF0C\u5FEB\u6EFF\u5E06\uFF01\u300D",
      "zh-CN": "\u300C\u542C\u89C1\u98CE\u94C3\u6025\u54CD\u4E86\u5417\uFF1F\u90A3\u662F\u987A\u98CE\u5C06\u81F3\u7684\u6697\u53F7\uFF0C\u5FEB\u6EE1\u5E06\uFF01\u300D",
      en: '"Hear the windchime quicken? A tailwind is rolling in\u2014spread full canvas!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +9%",
      "zh-CN": "\u822A\u901F +9%",
      en: "+9% Sailing Speed"
    },
    speedBonus: 0.09
  },
  {
    id: "kuroda_ren",
    rarity: "rare",
    icon: "\u{1F338}",
    homePortId: "tsukikyo",
    kingdom: "moonrise",
    cost: 340,
    name: {
      "zh-TW": "\u9ED1\u7530\u84EE",
      "zh-CN": "\u9ED1\u7530\u83B2",
      en: "Kuroda Ren"
    },
    title: {
      "zh-TW": "\u6708\u51FA\u75BE\u98A8\u822A\u6D77\u58EB",
      "zh-CN": "\u6708\u51FA\u75BE\u98CE\u822A\u6D77\u58EB",
      en: "Moonrise Gale Navigator"
    },
    role: {
      "zh-TW": "\u661F\u5716\u638C\u8235\u4F7F\u30FB\u75BE\u98A8\u526F\u5B98",
      "zh-CN": "\u661F\u56FE\u638C\u8235\u4F7F\u30FB\u75BE\u98CE\u526F\u5B98",
      en: "Star-Chart Helmsman"
    },
    quote: {
      "zh-TW": "\u300C\u6708\u4EAC\u6D77\u98A8\u81EA\u6709\u7BC0\u5F8B\uFF0C\u9806\u6AFB\u6F6E\u800C\u884C\uFF0C\u9023\u66B4\u96F7\u4E5F\u8FFD\u4E0D\u4E0A\u6211\u5011\u7684\u8239\u5C3E\u3002\u300D",
      "zh-CN": "\u300C\u6708\u4EAC\u6D77\u98CE\u81EA\u6709\u8282\u5F8B\uFF0C\u987A\u6A31\u6F6E\u800C\u884C\uFF0C\u8FDE\u66B4\u96F7\u4E5F\u8FFD\u4E0D\u4E0A\u6211\u4EEC\u7684\u8239\u5C3E\u3002\u300D",
      en: '"Tsukikyo\u2019s gales follow a hidden cadence\u2014ride the sakura current, and not even thunder can catch our wake."'
    },
    perkLabel: {
      "zh-TW": "\u5168\u8266\u822A\u901F +14%",
      "zh-CN": "\u5168\u8230\u822A\u901F +14%",
      en: "+14% Sailing Speed"
    },
    speedBonus: 0.14
  },
  {
    id: "tachibana_kaede",
    rarity: "rare",
    icon: "\u{1F376}",
    homePortId: "tsukikyo",
    kingdom: "moonrise",
    cost: 330,
    name: { "zh-TW": "\u6A58\u6953", "zh-CN": "\u6A58\u67AB", en: "Tachibana Kaede" },
    title: { "zh-TW": "\u82B1\u971E\u91C0\u574A\u5973\u7576\u5BB6", "zh-CN": "\u82B1\u971E\u917F\u574A\u5973\u5F53\u5BB6", en: "Mistress of Hanakasumi Brewery" },
    role: { "zh-TW": "\u7279\u7522\u5546\u9053\u30FB\u7D55\u5B78\u8F14\u52A9", "zh-CN": "\u7279\u4EA7\u5546\u9053\u30FB\u7EDD\u5B66\u8F85\u52A9", en: "Artisan Vintner & Tactician" },
    quote: {
      "zh-TW": "\u300C\u82B1\u971E\u79D8\u91C0\u4E0D\u53EA\u50F9\u62B5\u9EC3\u91D1\uFF0C\u98F2\u4E0B\u4E00\u76DE\u66F4\u80FD\u4EE4\u6B66\u4EBA\u771F\u6C23\u7FFB\u6E67\u4E0D\u606F\u3002\u300D",
      "zh-CN": "\u300C\u82B1\u971E\u79D8\u917F\u4E0D\u53EA\u4EF7\u62B5\u9EC4\u91D1\uFF0C\u996E\u4E0B\u4E00\u76CF\u66F4\u80FD\u4EE4\u6B66\u4EBA\u771F\u6C14\u7FFB\u6D8C\u4E0D\u606F\u3002\u300D",
      en: '"Hanakasumi sake is worth more than gold\u2014a single cup rekindles a warrior\u2019s qi."'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +13%\u30FB\u7D55\u5B78\u51B7\u537B -12%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +13%\u30FB\u7EDD\u5B66\u51B7\u5374 -12%",
      en: "+13% Trade Sell Price \xB7 -12% Skill Cooldown"
    },
    tradeSellBonus: 0.13,
    skillCdBonus: 0.12
  },
  {
    id: "minamoto_hayate",
    rarity: "super",
    icon: "\u{1F319}",
    homePortId: "tsukikyo",
    kingdom: "moonrise",
    cost: 560,
    unlockReq: {
      kind: "kingdom_rep",
      kingdom: "moonrise",
      minRep: 60,
      label: {
        "zh-TW": "\u6708\u51FA\u5E1D\u570B\u8072\u671B\u9054 60",
        "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u58F0\u671B\u8FBE 60",
        en: "Reach 60 Moonrise Empire Reputation"
      }
    },
    name: { "zh-TW": "\u6E90\u75BE\u98A8", "zh-CN": "\u6E90\u75BE\u98CE", en: "Minamoto Hayate" },
    title: { "zh-TW": "\u6708\u51FA\u5FA1\u524D\u5DE1\u6D77\u5C07", "zh-CN": "\u6708\u51FA\u5FA1\u524D\u5DE1\u6D77\u5C06", en: "Imperial Moonrise Vanguard" },
    role: { "zh-TW": "\u75BE\u98A8\u7A81\u64CA\u30FB\u7832\u822A\u526F\u5B98", "zh-CN": "\u75BE\u98CE\u7A81\u51FB\u30FB\u70AE\u822A\u526F\u5B98", en: "Swift-Strike Fleet Commander" },
    quote: {
      "zh-TW": "\u300C\u5F97\u6708\u4EAC\u671D\u5EF7\u4FE1\u91CD\u8005\uFF0C\u7576\u914D\u6700\u5FEB\u7684\u5E06\u8207\u6700\u6E96\u7684\u9023\u73E0\u7832\uFF01\u300D",
      "zh-CN": "\u300C\u5F97\u6708\u4EAC\u671D\u5EF7\u4FE1\u91CD\u8005\uFF0C\u5F53\u914D\u6700\u5FEB\u7684\u5E06\u4E0E\u6700\u51C6\u7684\u8FDE\u73E0\u70AE\uFF01\u300D",
      en: '"One trusted by Tsukikyo\u2019s court deserves the swiftest sails and sharpest salvos!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +18%\u30FB\u88DD\u586B\u901F\u5EA6 +17%",
      "zh-CN": "\u822A\u901F +18%\u30FB\u88C5\u586B\u901F\u5EA6 +17%",
      en: "+18% Sailing Speed \xB7 +17% Reload Speed"
    },
    speedBonus: 0.18,
    reloadBonus: 0.17
  },
  {
    id: "kagetsu_yukihime",
    rarity: "legendary",
    icon: "\u{1F311}",
    homePortId: "tsukikyo",
    kingdom: "moonrise",
    cost: 950,
    unlockReq: {
      kind: "story_done",
      storyId: "moonrise_truth",
      label: {
        "zh-TW": "\u5B8C\u6210\u4E3B\u7DDA\u300A\u6708\u4E0B\u771F\u76F8\u30FB\u5F71\u6708\u5BC6\u5377\u300B",
        "zh-CN": "\u5B8C\u6210\u4E3B\u7EBF\u300A\u6708\u4E0B\u771F\u76F8\u30FB\u5F71\u6708\u5BC6\u5377\u300B",
        en: 'Complete Story "Truth Beneath the Moon \u2014 Kagemoon Scroll"'
      }
    },
    name: { "zh-TW": "\u5F71\u6708\u96EA\u59EC", "zh-CN": "\u5F71\u6708\u96EA\u59EC", en: "Kagetsu Yukihime" },
    title: { "zh-TW": "\u5F71\u6708\u6D41\u5B97\u4E3B\u30FB\u6708\u8755\u4E4B\u5F71", "zh-CN": "\u5F71\u6708\u6D41\u5B97\u4E3B\u30FB\u6708\u8680\u4E4B\u5F71", en: "Grandmaster of the Kagemoon School" },
    role: { "zh-TW": "\u6708\u4E0B\u79D8\u65AC\u30FB\u50B3\u5947\u528D\u59EC", "zh-CN": "\u6708\u4E0B\u79D8\u65A9\u30FB\u4F20\u5947\u5251\u59EC", en: "Legendary Eclipse Blade" },
    quote: {
      "zh-TW": "\u300C\u65E2\u5DF2\u63ED\u958B\u5F71\u6708\u5BC6\u5377\u4E4B\u79D8\uFF0C\u6B64\u5203\u4FBF\u70BA\u4F60\u65AC\u65B7\u842C\u6D0B\u4E00\u5207\u865B\u5984\u3002\u300D",
      "zh-CN": "\u300C\u65E2\u5DF2\u63ED\u5F00\u5F71\u6708\u5BC6\u5377\u4E4B\u79D8\uFF0C\u6B64\u5203\u4FBF\u4E3A\u4F60\u65A9\u65AD\u4E07\u6D0B\u4E00\u5207\u865A\u5984\u3002\u300D",
      en: '"Having uncovered the Kagemoon Scroll\u2019s truth, my blade shall cleave every shadow on the sea for you."'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +24%\u30FB\u7D55\u5B78\u51B7\u537B -30%\u30FB\u88DD\u586B\u901F\u5EA6 +22%",
      "zh-CN": "\u822A\u901F +24%\u30FB\u7EDD\u5B66\u51B7\u5374 -30%\u30FB\u88C5\u586B\u901F\u5EA6 +22%",
      en: "+24% Speed \xB7 -30% Skill CD \xB7 +22% Reload Speed"
    },
    speedBonus: 0.24,
    skillCdBonus: 0.3,
    reloadBonus: 0.22
  },
  // =========================================================================
  // 4. CHUNYU CITY (春雨城 · changfeng) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "chen_mujiang",
    rarity: "regular",
    icon: "\u{1FAB5}",
    homePortId: "chunyu",
    kingdom: "changfeng",
    cost: 160,
    name: { "zh-TW": "\u9673\u6728\u5320", "zh-CN": "\u9648\u6728\u5320", en: "Chen Mujiang" },
    title: { "zh-TW": "\u6625\u96E8\u8239\u5862\u4FEE\u88DC\u5320", "zh-CN": "\u6625\u96E8\u8239\u575E\u4FEE\u8865\u5320", en: "Chunyu Dockyard Shipwright" },
    role: { "zh-TW": "\u7DCA\u6025\u5835\u6F0F\u30FB\u4FEE\u8239\u898B\u7FD2", "zh-CN": "\u7D27\u6025\u5835\u6F0F\u30FB\u4FEE\u8239\u89C1\u4E60", en: "Damage-Control Carpenter" },
    quote: {
      "zh-TW": "\u300C\u53EA\u8981\u6850\u6CB9\u8207\u6749\u6728\u5920\u591A\uFF0C\u7832\u773C\u518D\u5927\u6211\u4E5F\u80FD\u4E00\u70B7\u9999\u88DC\u5E73\uFF01\u300D",
      "zh-CN": "\u300C\u53EA\u8981\u6850\u6CB9\u4E0E\u6749\u6728\u591F\u591A\uFF0C\u70AE\u773C\u518D\u5927\u6211\u4E5F\u80FD\u4E00\u70B7\u9999\u8865\u5E73\uFF01\u300D",
      en: '"Give me tung oil and cedar planks, and I\u2019ll patch any cannon hole before the incense burns down!"'
    },
    perkLabel: {
      "zh-TW": "\u6436\u4FEE\u56DE\u5FA9 +12%\u30FB\u6E1B\u50B7 +6%",
      "zh-CN": "\u62A2\u4FEE\u56DE\u590D +12%\u30FB\u51CF\u4F24 +6%",
      en: "+12% Brace Heal \xB7 +6% Damage Reduction"
    },
    braceHealBonus: 0.12,
    dmgReduction: 0.06
  },
  {
    id: "su_wanqing",
    rarity: "rare",
    icon: "\u{1F527}",
    homePortId: "chunyu",
    kingdom: "changfeng",
    cost: 360,
    name: {
      "zh-TW": "\u8607\u5A49\u6E05",
      "zh-CN": "\u82CF\u5A49\u6E05",
      en: "Su Wanqing"
    },
    title: {
      "zh-TW": "\u6625\u96E8\u706B\u5668\u5DE7\u5320",
      "zh-CN": "\u6625\u96E8\u706B\u5668\u5DE7\u5320",
      en: "Chunyu Artificer Engineer"
    },
    role: {
      "zh-TW": "\u6A5F\u95DC\u640D\u7BA1\u5927\u5E2B\u30FB\u5DE5\u9020\u526F\u5B98",
      "zh-CN": "\u673A\u5173\u635F\u7BA1\u5927\u5E08\u30FB\u5DE5\u9020\u526F\u5B98",
      en: "Chief Ordnance & Repair Artificer"
    },
    quote: {
      "zh-TW": "\u300C\u6625\u96E8\u5175\u5DE5\u7684\u9F52\u8F2A\u5F9E\u4E0D\u5361\u6BBC\uFF0C\u9580\u6D3E\u7D55\u5B78\u8207\u8239\u8259\u6436\u4FEE\u7686\u4EA4\u7D66\u6211\u8ABF\u6821\uFF01\u300D",
      "zh-CN": "\u300C\u6625\u96E8\u5175\u5DE5\u7684\u9F7F\u8F6E\u4ECE\u4E0D\u5361\u58F3\uFF0C\u95E8\u6D3E\u7EDD\u5B66\u4E0E\u8239\u8231\u62A2\u4FEE\u7686\u4EA4\u7ED9\u6211\u8C03\u6821\uFF01\u300D",
      en: '"Chunyu clockwork never jams\u2014leave both sect-art tuning and emergency hull repairs to me!"'
    },
    perkLabel: {
      "zh-TW": "\u7D55\u5B78\u51B7\u537B -18%\u30FB\u6436\u4FEE\u56DE\u5FA9 +25%",
      "zh-CN": "\u7EDD\u5B66\u51B7\u5374 -18%\u30FB\u62A2\u4FEE\u56DE\u590D +25%",
      en: "-18% Sect Skill Cooldown \xB7 +25% Brace Heal"
    },
    skillCdBonus: 0.18,
    braceHealBonus: 0.25
  },
  {
    id: "he_qiaoshou",
    rarity: "rare",
    icon: "\u2699\uFE0F",
    homePortId: "chunyu",
    kingdom: "changfeng",
    cost: 350,
    name: { "zh-TW": "\u4F55\u5DE7\u624B", "zh-CN": "\u4F55\u5DE7\u624B", en: "He Qiaoshou" },
    title: { "zh-TW": "\u5929\u5DE5\u95A3\u9023\u767C\u5E2B", "zh-CN": "\u5929\u5DE5\u9601\u8FDE\u53D1\u5E08", en: "Tiangong Repeater Wright" },
    role: { "zh-TW": "\u5FEB\u88DD\u7832\u67B6\u30FB\u706B\u5668\u526F\u5B98", "zh-CN": "\u5FEB\u88C5\u70AE\u67B6\u30FB\u706B\u5668\u526F\u5B98", en: "Rapid-Breech Gunsmith" },
    quote: {
      "zh-TW": "\u300C\u6539\u826F\u904E\u7684\u9F52\u8F2A\u9000\u819B\u67B6\uFF0C\u80FD\u8B93\u6BCF\u4E00\u9580\u91CD\u7832\u5C11\u82B1\u5169\u606F\u88DD\u586B\uFF01\u300D",
      "zh-CN": "\u300C\u6539\u826F\u8FC7\u7684\u9F7F\u8F6E\u9000\u819B\u67B6\uFF0C\u80FD\u8BA9\u6BCF\u4E00\u95E8\u91CD\u70AE\u5C11\u82B1\u4E24\u606F\u88C5\u586B\uFF01\u300D",
      en: '"My geared recoil carriages shave precious heartbeats off every broadside reload!"'
    },
    perkLabel: {
      "zh-TW": "\u88DD\u586B\u901F\u5EA6 +15%\u30FB\u706B\u7832\u50B7\u5BB3 +11%",
      "zh-CN": "\u88C5\u586B\u901F\u5EA6 +15%\u30FB\u706B\u70AE\u4F24\u5BB3 +11%",
      en: "+15% Reload Speed \xB7 +11% Cannon Damage"
    },
    reloadBonus: 0.15,
    cannonDmgBonus: 0.11
  },
  {
    id: "gongshu_mo",
    rarity: "super",
    icon: "\u{1F6E0}\uFE0F",
    homePortId: "chunyu",
    kingdom: "changfeng",
    cost: 550,
    unlockReq: {
      kind: "quest_done",
      questId: "q_sake_chunyu",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u82B1\u971E\u79D8\u91C0\u5357\u4E0B\u6625\u96E8\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u82B1\u971E\u79D8\u917F\u5357\u4E0B\u6625\u96E8\u300B",
        en: 'Complete Quest "Hanakasumi Sake South to Chunyu"'
      }
    },
    name: { "zh-TW": "\u516C\u8F38\u58A8", "zh-CN": "\u516C\u8F93\u58A8", en: "Gongshu Mo" },
    title: { "zh-TW": "\u9577\u5CF0\u8ECD\u5DE5\u7E3D\u76E3", "zh-CN": "\u957F\u5CF0\u519B\u5DE5\u603B\u76D1", en: "Changfeng Chief Ordnance Director" },
    role: { "zh-TW": "\u5929\u5DE5\u6A5F\u95DC\u7E3D\u5E2B\u30FB\u5DE5\u9020\u540D\u5C07", "zh-CN": "\u5929\u5DE5\u673A\u5173\u603B\u5E08\u30FB\u5DE5\u9020\u540D\u5C06", en: "Grand Master of Tiangong Works" },
    quote: {
      "zh-TW": "\u300C\u597D\u9152\u914D\u5947\u5DE7\uFF01\u98F2\u5B8C\u9019\u58C7\u82B1\u971E\u91C0\uFF0C\u6211\u4FBF\u66FF\u4F60\u7684\u65D7\u8266\u88DD\u4E0A\u5929\u5DE5\u79D8\u8EF8\uFF01\u300D",
      "zh-CN": "\u300C\u597D\u9152\u914D\u5947\u5DE7\uFF01\u996E\u5B8C\u8FD9\u575B\u82B1\u971E\u917F\uFF0C\u6211\u4FBF\u66FF\u4F60\u7684\u65D7\u8230\u88C5\u4E0A\u5929\u5DE5\u79D8\u8F74\uFF01\u300D",
      en: '"Fine sake fuels fine engineering! After this jar of Hanakasumi, I\u2019ll refit your flagship with Tiangong drives!"'
    },
    perkLabel: {
      "zh-TW": "\u88DD\u586B\u901F\u5EA6 +20%\u30FB\u7D55\u5B78\u51B7\u537B -20%",
      "zh-CN": "\u88C5\u586B\u901F\u5EA6 +20%\u30FB\u7EDD\u5B66\u51B7\u5374 -20%",
      en: "+20% Reload Speed \xB7 -20% Skill Cooldown"
    },
    reloadBonus: 0.2,
    skillCdBonus: 0.2
  },
  {
    id: "zhuge_tianji",
    rarity: "legendary",
    icon: "\u{1F9ED}",
    homePortId: "chunyu",
    kingdom: "changfeng",
    cost: 900,
    unlockReq: {
      kind: "wonders_min",
      count: 4,
      label: {
        "zh-TW": "\u63A2\u7D22\u767C\u73FE\u81F3\u5C11 4 \u5EA7\u842C\u6D0B\u5947\u89C0",
        "zh-CN": "\u63A2\u7D22\u53D1\u73B0\u81F3\u5C11 4 \u5EA7\u4E07\u6D0B\u5947\u89C2",
        en: "Discover at least 4 Sea Wonders"
      }
    },
    name: { "zh-TW": "\u8AF8\u845B\u5929\u6A5F", "zh-CN": "\u8BF8\u845B\u5929\u673A", en: "Zhuge Tianji" },
    title: { "zh-TW": "\u5947\u9580\u9041\u7532\u30FB\u842C\u6D0B\u661F\u8C61\u5E2B", "zh-CN": "\u5947\u95E8\u9041\u7532\u30FB\u4E07\u6D0B\u661F\u8C61\u5E08", en: "Qimen Stargazer of the Myriad Sea" },
    role: { "zh-TW": "\u5947\u9580\u98A8\u9663\u30FB\u50B3\u5947\u8ECD\u5E2B", "zh-CN": "\u5947\u95E8\u98CE\u9635\u30FB\u4F20\u5947\u519B\u5E08", en: "Legendary Qimen Strategist" },
    quote: {
      "zh-TW": "\u300C\u56DB\u6D77\u5947\u89C0\u661F\u4F4D\u5DF2\u5168\u6578\u6B78\u76E4\uFF0C\u98A8\u5411\u3001\u6F6E\u6C50\u3001\u7832\u706B\u7686\u5728\u543E\u638C\u4E2D\u63A8\u6F14\uFF01\u300D",
      "zh-CN": "\u300C\u56DB\u6D77\u5947\u89C2\u661F\u4F4D\u5DF2\u5168\u6570\u5F52\u76D8\uFF0C\u98CE\u5411\u3001\u6F6E\u6C50\u3001\u70AE\u706B\u7686\u5728\u543E\u638C\u4E2D\u63A8\u6F14\uFF01\u300D",
      en: '"Four Sea Wonders aligned upon my astrolabe\u2014wind, tide, and cannon fire now obey my calculations!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +22%\u30FB\u7D55\u5B78\u51B7\u537B -28%\u30FB\u6436\u4FEE\u56DE\u5FA9 +30%",
      "zh-CN": "\u822A\u901F +22%\u30FB\u7EDD\u5B66\u51B7\u5374 -28%\u30FB\u62A2\u4FEE\u56DE\u590D +30%",
      en: "+22% Speed \xB7 -28% Skill CD \xB7 +30% Brace Heal"
    },
    speedBonus: 0.22,
    skillCdBonus: 0.28,
    braceHealBonus: 0.3
  },
  // =========================================================================
  // 5. JINGBEI FORTRESS PORT (靖北港 · coalition) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "han_shizhong",
    rarity: "regular",
    icon: "\u2744\uFE0F",
    homePortId: "jingbei",
    kingdom: "coalition",
    cost: 170,
    name: { "zh-TW": "\u97D3\u5B88\u5FE0", "zh-CN": "\u97E9\u5B88\u5FE0", en: "Han Shouzhong" },
    title: { "zh-TW": "\u9756\u5317\u51B0\u54E8\u5B88\u5175", "zh-CN": "\u9756\u5317\u51B0\u54E8\u5B88\u5175", en: "Jingbei Frost-Watch Sentinel" },
    role: { "zh-TW": "\u5BD2\u6D77\u77AD\u671B\u30FB\u6297\u5996\u898B\u7FD2", "zh-CN": "\u5BD2\u6D77\u77AD\u671B\u30FB\u6297\u5996\u89C1\u4E60", en: "Northern Lookout" },
    quote: {
      "zh-TW": "\u300C\u5317\u6E9F\u5BD2\u9727\u88E1\u5996\u706B\u4E00\u9583\uFF0C\u6211\u4FBF\u80FD\u6436\u5148\u5831\u51FA\u5996\u8266\u7684\u65B9\u4F4D\uFF01\u300D",
      "zh-CN": "\u300C\u5317\u6E9F\u5BD2\u96FE\u91CC\u5996\u706B\u4E00\u95EA\uFF0C\u6211\u4FBF\u80FD\u62A2\u5148\u62A5\u51FA\u5996\u8230\u7684\u65B9\u4F4D\uFF01\u300D",
      en: '"The instant demon-fire flickers in the boreal mist, I\u2019ll call out their bearing!"'
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +10%\u30FB\u6E1B\u50B7 +6%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +10%\u30FB\u51CF\u4F24 +6%",
      en: "+10% Boss & Demon Damage \xB7 +6% Damage Reduction"
    },
    bossDmgBonus: 0.1,
    dmgReduction: 0.06
  },
  {
    id: "tie_xuanming",
    rarity: "rare",
    icon: "\u{1F6E1}\uFE0F",
    homePortId: "jingbei",
    kingdom: "coalition",
    cost: 420,
    name: {
      "zh-TW": "\u9435\u7384\u51A5",
      "zh-CN": "\u94C1\u7384\u51A5",
      en: "Tie Xuanming"
    },
    title: {
      "zh-TW": "\u9756\u5317\u7834\u51B0\u5148\u92D2",
      "zh-CN": "\u9756\u5317\u7834\u51B0\u5148\u950B",
      en: "Jingbei Icebreaker Vanguard"
    },
    role: {
      "zh-TW": "\u93AE\u5996\u9435\u58C1\u5C07\u8ECD\u30FB\u6297\u5996\u526F\u5B98",
      "zh-CN": "\u9547\u5996\u94C1\u58C1\u5C06\u519B\u30FB\u6297\u5996\u526F\u5B98",
      en: "Anti-Demon Bastion Commander"
    },
    quote: {
      "zh-TW": "\u300C\u5317\u6E9F\u5BD2\u5996\u7E31\u4F7F\u906E\u5929\u853D\u65E5\uFF0C\u649E\u4E0A\u9756\u5317\u7384\u9435\u76FE\u8266\u4E5F\u53EA\u80FD\u788E\u6210\u51B0\u6E23\uFF01\u300D",
      "zh-CN": "\u300C\u5317\u6E9F\u5BD2\u5996\u7EB5\u4F7F\u906E\u5929\u853D\u65E5\uFF0C\u649E\u4E0A\u9756\u5317\u7384\u94C1\u76FE\u8230\u4E5F\u53EA\u80FD\u788E\u6210\u51B0\u6E23\uFF01\u300D",
      en: '"Though northern fiends darken the frost horizon, they will shatter like ice against Jingbei iron!"'
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +25%\u30FB\u6E1B\u50B7 +12%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +25%\u30FB\u51CF\u4F24 +12%",
      en: "+25% Boss & Demon Damage \xB7 +12% Damage Reduction"
    },
    bossDmgBonus: 0.25,
    dmgReduction: 0.12
  },
  {
    id: "wei_binghe",
    rarity: "rare",
    icon: "\u{1F9CA}",
    homePortId: "jingbei",
    kingdom: "coalition",
    cost: 370,
    name: { "zh-TW": "\u9B4F\u51B0\u6CB3", "zh-CN": "\u9B4F\u51B0\u6CB3", en: "Wei Binghe" },
    title: { "zh-TW": "\u7384\u9435\u91AB\u5B98\u6821\u5C09", "zh-CN": "\u7384\u94C1\u533B\u5B98\u6821\u5C09", en: "Black-Iron Field Surgeon" },
    role: { "zh-TW": "\u5BD2\u6D77\u640D\u7BA1\u30FB\u9632\u79A6\u526F\u5B98", "zh-CN": "\u5BD2\u6D77\u635F\u7BA1\u30FB\u9632\u5FA1\u526F\u5B98", en: "Coalition Hull & Crew Warden" },
    quote: {
      "zh-TW": "\u300C\u5728\u5317\u6E9F\u6253\u4ED7\uFF0C\u6D3B\u4E0B\u4F86\u7684\u4EBA\u624D\u80FD\u5E36\u8D70\u5996\u6838\u2014\u2014\u8239\u677F\u548C\u5144\u5F1F\u6211\u4E00\u500B\u90FD\u4E0D\u4E1F\uFF01\u300D",
      "zh-CN": "\u300C\u5728\u5317\u6E9F\u6253\u4ED7\uFF0C\u6D3B\u4E0B\u6765\u7684\u4EBA\u624D\u80FD\u5E26\u8D70\u5996\u6838\u2014\u2014\u8239\u677F\u548C\u5144\u5F1F\u6211\u4E00\u4E2A\u90FD\u4E0D\u4E22\uFF01\u300D",
      en: '"In the Boreal Sea, survivors claim the Demon Cores\u2014I lose neither planks nor crew!"'
    },
    perkLabel: {
      "zh-TW": "\u6E1B\u50B7 +13%\u30FB\u6436\u4FEE\u56DE\u5FA9 +20%",
      "zh-CN": "\u51CF\u4F24 +13%\u30FB\u62A2\u4FEE\u56DE\u590D +20%",
      en: "+13% Damage Reduction \xB7 +20% Brace Heal"
    },
    dmgReduction: 0.13,
    braceHealBonus: 0.2
  },
  {
    id: "meng_pojun",
    rarity: "super",
    icon: "\u{1F528}",
    homePortId: "jingbei",
    kingdom: "coalition",
    cost: 580,
    unlockReq: {
      kind: "quest_done",
      questId: "q_iron_jingbei",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u91DC\u5C71\u7384\u9435\u99B3\u63F4\u9756\u5317\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u91DC\u5C71\u7384\u94C1\u9A70\u63F4\u9756\u5317\u300B",
        en: 'Complete Quest "Fushan Black Iron for Jingbei Fortress"'
      }
    },
    name: { "zh-TW": "\u8499\u7834\u8ECD", "zh-CN": "\u8499\u7834\u519B", en: "Meng Pojun" },
    title: { "zh-TW": "\u91DC\u5C71\u7384\u9435\u9444\u7532\u7763", "zh-CN": "\u91DC\u5C71\u7384\u94C1\u94F8\u7532\u7763", en: "Fushan Black-Iron Armor Provost" },
    role: { "zh-TW": "\u56DB\u570B\u806F\u9632\u91CD\u7532\u30FB\u9435\u58C1\u540D\u5C07", "zh-CN": "\u56DB\u56FD\u8054\u9632\u91CD\u7532\u30FB\u94C1\u58C1\u540D\u5C06", en: "Coalition Siege Bastion Master" },
    quote: {
      "zh-TW": "\u300C\u591A\u8B1D\u4F60\u7684\u91DC\u5C71\u7384\u9435\uFF01\u9019\u5C64\u65B0\u9444\u7684\u93AE\u5996\u92FC\u677F\uFF0C\u8DB3\u4EE4\u6575\u7832\u76E1\u6578\u5F48\u958B\uFF01\u300D",
      "zh-CN": "\u300C\u591A\u8C22\u4F60\u7684\u91DC\u5C71\u7384\u94C1\uFF01\u8FD9\u5C42\u65B0\u94F8\u7684\u9547\u5996\u94A2\u677F\uFF0C\u8DB3\u4EE4\u654C\u70AE\u5C3D\u6570\u5F39\u5F00\uFF01\u300D",
      en: '"Thanks to your Fushan black iron, these freshly forged plates will deflect every demon salvo!"'
    },
    perkLabel: {
      "zh-TW": "\u6E1B\u50B7 +18%\u30FB\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +22%",
      "zh-CN": "\u51CF\u4F24 +18%\u30FB\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +22%",
      en: "+18% Damage Reduction \xB7 +22% Boss & Demon Damage"
    },
    dmgReduction: 0.18,
    bossDmgBonus: 0.22
  },
  {
    id: "yue_zhenbei",
    rarity: "legendary",
    icon: "\u{1F409}",
    homePortId: "jingbei",
    kingdom: "coalition",
    cost: 980,
    unlockReq: {
      kind: "story_done",
      storyId: "jingbei_oath",
      label: {
        "zh-TW": "\u5B8C\u6210\u4E3B\u7DDA\u300A\u9756\u5317\u76DF\u7D04\u30FB\u5BD2\u6E9F\u93AE\u5996\u8A18\u300B",
        "zh-CN": "\u5B8C\u6210\u4E3B\u7EBF\u300A\u9756\u5317\u76DF\u7EA6\u30FB\u5BD2\u6E9F\u9547\u5996\u8BB0\u300B",
        en: 'Complete Story "The Jingbei Oath \u2014 Northern Demon Watch"'
      }
    },
    name: { "zh-TW": "\u5CB3\u93AE\u5317", "zh-CN": "\u5CB3\u9547\u5317", en: "Yue Zhenbei" },
    title: { "zh-TW": "\u9756\u5317\u56DB\u570B\u806F\u9632\u5927\u5143\u5E25", "zh-CN": "\u9756\u5317\u56DB\u56FD\u8054\u9632\u5927\u5143\u5E05", en: "Grand Marshal of the Jingbei Coalition" },
    role: { "zh-TW": "\u93AE\u6D77\u65AC\u5996\u30FB\u50B3\u5947\u7D71\u5E25", "zh-CN": "\u9547\u6D77\u65A9\u5996\u30FB\u4F20\u5947\u7EDF\u5E05", en: "Legendary Northern Demon-Slayer" },
    quote: {
      "zh-TW": "\u300C\u56DB\u570B\u76DF\u8A93\u672A\u5BD2\uFF0C\u5BD2\u6E9F\u5996\u738B\u8C48\u6562\u5357\u72AF\uFF01\u96A8\u672C\u5E25\u5347\u65D7\uFF0C\u8E0F\u5E73\u5317\u6E9F\u5996\u5DE2\uFF01\u300D",
      "zh-CN": "\u300C\u56DB\u56FD\u76DF\u8A93\u672A\u5BD2\uFF0C\u5BD2\u6E9F\u5996\u738B\u5C82\u6562\u5357\u72AF\uFF01\u968F\u672C\u5E05\u5347\u65D7\uFF0C\u8E0F\u5E73\u5317\u6E9F\u5996\u5DE2\uFF01\u300D",
      en: '"The Four Kingdoms\u2019 oath still burns\u2014hoist my banner and crush the Boreal Demon fleet!"'
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +32%\u30FB\u6E1B\u50B7 +22%\u30FB\u706B\u7832\u50B7\u5BB3 +20%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +32%\u30FB\u51CF\u4F24 +22%\u30FB\u706B\u70AE\u4F24\u5BB3 +20%",
      en: "+32% Boss/Demon Dmg \xB7 +22% Dmg Reduction \xB7 +20% Cannon Dmg"
    },
    bossDmgBonus: 0.32,
    dmgReduction: 0.22,
    cannonDmgBonus: 0.2
  },
  // =========================================================================
  // 6. BLACKTIDE HAVEN (黑潮之港 · outlaw) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "a_gou_plunder",
    rarity: "regular",
    icon: "\u{1FA9D}",
    homePortId: "blacktide",
    kingdom: "outlaw",
    cost: 145,
    name: { "zh-TW": "\u9435\u9264\u963F\u72D7", "zh-CN": "\u94C1\u94A9\u963F\u72D7", en: "Iron-Hook Agou" },
    title: { "zh-TW": "\u9ED1\u6F6E\u6488\u5BF6\u5C0F\u5352", "zh-CN": "\u9ED1\u6F6E\u635E\u5B9D\u5C0F\u5352", en: "Blacktide Salvage Hand" },
    role: { "zh-TW": "\u6697\u8259\u641C\u522E\u30FB\u898B\u7FD2\u6D77\u76DC", "zh-CN": "\u6697\u8231\u641C\u522E\u30FB\u89C1\u4E60\u6D77\u76D7", en: "Wreckage Scavenger" },
    quote: {
      "zh-TW": "\u300C\u5225\u6025\u8457\u8D70\uFF0C\u6C89\u8239\u5E95\u8259\u9084\u6709\u5169\u888B\u9280\u9320\uFF0C\u8B93\u6211\u4E00\u9264\u6488\u4E0A\u4F86\uFF01\u300D",
      "zh-CN": "\u300C\u522B\u6025\u7740\u8D70\uFF0C\u6C89\u8239\u5E95\u8231\u8FD8\u6709\u4E24\u888B\u94F6\u952D\uFF0C\u8BA9\u6211\u4E00\u94A9\u635E\u4E0A\u6765\uFF01\u300D",
      en: '"Hold the helm! There\u2019s still two sacks of silver in that wreck\u2014let my hook grab \u2019em!"'
    },
    perkLabel: {
      "zh-TW": "\u6253\u6488\u8207\u52AB\u63A0\u9280\u5169 +10%\u30FB\u822A\u901F +6%",
      "zh-CN": "\u6253\u635E\u4E0E\u52AB\u63A0\u94F6\u4E24 +10%\u30FB\u822A\u901F +6%",
      en: "+10% Plunder Silver \xB7 +6% Sailing Speed"
    },
    plunderBonus: 0.1,
    speedBonus: 0.06
  },
  {
    id: "hong_shaniang",
    rarity: "rare",
    icon: "\u{1F3F4}\u200D\u2620\uFE0F",
    homePortId: "blacktide",
    kingdom: "outlaw",
    cost: 400,
    name: {
      "zh-TW": "\u7D05\u7802\u5A18",
      "zh-CN": "\u7EA2\u7802\u5A18",
      en: "Hong Shaniang"
    },
    title: {
      "zh-TW": "\u9ED1\u6F6E\u96D9\u5200\u5973\u689F",
      "zh-CN": "\u9ED1\u6F6E\u53CC\u5200\u5973\u67AD",
      en: "Twin-Blade Corsairess of Blacktide"
    },
    role: {
      "zh-TW": "\u52AB\u63A0\u6025\u5148\u92D2\u30FB\u6D77\u76DC\u526F\u5B98",
      "zh-CN": "\u52AB\u63A0\u6025\u5148\u950B\u30FB\u6D77\u76D7\u526F\u5B98",
      en: "Corsair Plunder Captain"
    },
    quote: {
      "zh-TW": "\u300C\u9ED1\u6F6E\u7684\u898F\u77E9\u5F88\u7C21\u55AE\u2014\u2014\u8DD1\u5F97\u6BD4\u5B98\u8239\u5FEB\uFF0C\u6488\u5F97\u6BD4\u9F8D\u738B\u591A\uFF01\u300D",
      "zh-CN": "\u300C\u9ED1\u6F6E\u7684\u89C4\u77E9\u5F88\u7B80\u5355\u2014\u2014\u8DD1\u5F97\u6BD4\u5B98\u8239\u5FEB\uFF0C\u635E\u5F97\u6BD4\u9F99\u738B\u591A\uFF01\u300D",
      en: '"Blacktide\u2019s code is simple\u2014outsail the imperial cutters, and haul more treasure than the Dragon King!"'
    },
    perkLabel: {
      "zh-TW": "\u6253\u6488\u8207\u52AB\u63A0\u9280\u5169 +30%\u30FB\u822A\u901F +10%",
      "zh-CN": "\u6253\u635E\u4E0E\u52AB\u63A0\u94F6\u4E24 +30%\u30FB\u822A\u901F +10%",
      en: "+30% Plunder & Salvage Silver \xB7 +10% Speed"
    },
    plunderBonus: 0.3,
    speedBonus: 0.1
  },
  {
    id: "du_duyan",
    rarity: "rare",
    icon: "\u{1F4A3}",
    homePortId: "blacktide",
    kingdom: "outlaw",
    cost: 360,
    name: { "zh-TW": "\u675C\u7368\u773C", "zh-CN": "\u675C\u72EC\u773C", en: "One-Eye Du" },
    title: { "zh-TW": "\u9ED1\u6F6E\u70C8\u706B\u7832\u9577", "zh-CN": "\u9ED1\u6F6E\u70C8\u706B\u70AE\u957F", en: "Blacktide Powder-Keg Master" },
    role: { "zh-TW": "\u93C8\u5F48\u706B\u653B\u30FB\u6D77\u76DC\u7832\u5B98", "zh-CN": "\u94FE\u5F39\u706B\u653B\u30FB\u6D77\u76D7\u70AE\u5B98", en: "Corsair Fire-Shot Gunner" },
    quote: {
      "zh-TW": "\u300C\u52A0\u500D\u706B\u85E5\u3001\u96D9\u500D\u5A01\u52E2\uFF01\u7BA1\u4ED6\u662F\u5546\u8239\u9084\u662F\u5996\u8266\uFF0C\u5148\u5403\u6211\u4E00\u8F2A\u9ED1\u706B\u9F4A\u5C04\uFF01\u300D",
      "zh-CN": "\u300C\u52A0\u500D\u706B\u836F\u3001\u53CC\u500D\u5A01\u52BF\uFF01\u7BA1\u4ED6\u662F\u5546\u8239\u8FD8\u662F\u5996\u8230\uFF0C\u5148\u5403\u6211\u4E00\u8F6E\u9ED1\u706B\u9F50\u5C04\uFF01\u300D",
      en: '"Double powder, double thunder! Merchant or demon, let \u2019em taste a Blacktide broadside!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +15%\u30FB\u6253\u6488\u52AB\u63A0 +16%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +15%\u30FB\u6253\u635E\u52AB\u63A0 +16%",
      en: "+15% Cannon Damage \xB7 +16% Plunder Silver"
    },
    cannonDmgBonus: 0.15,
    plunderBonus: 0.16
  },
  {
    id: "yan_jiuyou",
    rarity: "super",
    icon: "\u{1F5E1}\uFE0F",
    homePortId: "blacktide",
    kingdom: "outlaw",
    cost: 590,
    unlockReq: {
      kind: "quest_done",
      questId: "q_pirate_hunt",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u6E05\u527F\u9ED1\u6F6E\u52AB\u63A0\u8239\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u6E05\u527F\u9ED1\u6F6E\u52AB\u63A0\u8239\u300B",
        en: 'Complete Quest "Cull the Blacktide Raiders"'
      }
    },
    name: { "zh-TW": "\u95BB\u4E5D\u5E7D", "zh-CN": "\u960E\u4E5D\u5E7D", en: "Yan Jiuyou" },
    title: { "zh-TW": "\u65B7\u9B42\u6C34\u9053\u9ED1\u65D7\u7763", "zh-CN": "\u65AD\u9B42\u6C34\u9053\u9ED1\u65D7\u7763", en: "Black-Flag Reaver of Soulbreak Strait" },
    role: { "zh-TW": "\u4EE5\u66B4\u5236\u66B4\u30FB\u5F37\u8972\u540D\u5C07", "zh-CN": "\u4EE5\u66B4\u5236\u66B4\u30FB\u5F3A\u88AD\u540D\u5C06", en: "Renegade Corsair Tactician" },
    quote: {
      "zh-TW": "\u300C\u9ED1\u6F6E\u53EA\u670D\u5F37\u8005\uFF01\u80FD\u89AA\u624B\u6E05\u527F\u52AB\u63A0\u8266\u968A\u7684\u72E0\u89D2\u8272\uFF0C\u6211\u95BB\u4E5D\u5E7D\u7518\u9858\u6548\u52DE\uFF01\u300D",
      "zh-CN": "\u300C\u9ED1\u6F6E\u53EA\u670D\u5F3A\u8005\uFF01\u80FD\u4EB2\u624B\u6E05\u527F\u52AB\u63A0\u8230\u961F\u7684\u72E0\u89D2\u8272\uFF0C\u6211\u960E\u4E5D\u5E7D\u7518\u613F\u6548\u52B3\uFF01\u300D",
      en: '"Blacktide respects only strength! Anyone fierce enough to smash our raiders earns my blade!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +20%\u30FB\u6253\u6488\u52AB\u63A0 +26%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +20%\u30FB\u6253\u635E\u52AB\u63A0 +26%",
      en: "+20% Cannon Damage \xB7 +26% Plunder Silver"
    },
    cannonDmgBonus: 0.2,
    plunderBonus: 0.26
  },
  {
    id: "xiao_canglang",
    rarity: "legendary",
    icon: "\u2620\uFE0F",
    homePortId: "blacktide",
    kingdom: "outlaw",
    cost: 960,
    unlockReq: {
      kind: "story_done",
      storyId: "blacktide_ledger",
      label: {
        "zh-TW": "\u5B8C\u6210\u4E3B\u7DDA\u300A\u9ED1\u6F6E\u6697\u7D04\u30FB\u5343\u91D1\u5947\u8B00\u300B",
        "zh-CN": "\u5B8C\u6210\u4E3B\u7EBF\u300A\u9ED1\u6F6E\u6697\u7EA6\u30FB\u5343\u91D1\u5947\u8C0B\u300B",
        en: 'Complete Story "The Blacktide Ledger \u2014 Sovereign Gambit"'
      }
    },
    name: { "zh-TW": "\u856D\u84BC\u72FC", "zh-CN": "\u8427\u82CD\u72FC", en: "Xiao Canglang" },
    title: { "zh-TW": "\u842C\u6D0B\u6D77\u76DC\u738B\u76DF\u30FB\u9ED1\u6F6E\u72FC\u4E3B", "zh-CN": "\u4E07\u6D0B\u6D77\u76D7\u738B\u76DF\u30FB\u9ED1\u6F6E\u72FC\u4E3B", en: "Wolf-Lord of the Pirate Kings League" },
    role: { "zh-TW": "\u9ED1\u6F6E\u9738\u4E3B\u30FB\u50B3\u5947\u689F\u96C4", "zh-CN": "\u9ED1\u6F6E\u9738\u4E3B\u30FB\u4F20\u5947\u67AD\u96C4", en: "Legendary Corsair Sovereign" },
    quote: {
      "zh-TW": "\u300C\u65E2\u7136\u4F60\u9023\u9ED1\u6F6E\u6697\u5E33\u90FD\u6562\u7FFB\u958B\uFF0C\u90A3\u842C\u6D0B\u4E03\u6D77\u7684\u8CA1\u5BF6\u4FBF\u6B78\u6211\u5011\u5169\u4EBA\u5E73\u5206\uFF01\u300D",
      "zh-CN": "\u300C\u65E2\u7136\u4F60\u8FDE\u9ED1\u6F6E\u6697\u8D26\u90FD\u6562\u7FFB\u5F00\uFF0C\u90A3\u4E07\u6D0B\u4E03\u6D77\u7684\u8D22\u5B9D\u4FBF\u5F52\u6211\u4EEC\u4E24\u4EBA\u5E73\u5206\uFF01\u300D",
      en: '"Since you dared open the Blacktide Ledger, the riches of all seven seas are ours to split!"'
    },
    perkLabel: {
      "zh-TW": "\u6253\u6488\u52AB\u63A0 +32%\u30FB\u706B\u7832\u50B7\u5BB3 +24%\u30FB\u822A\u901F +20%",
      "zh-CN": "\u6253\u635E\u52AB\u63A0 +32%\u30FB\u706B\u70AE\u4F24\u5BB3 +24%\u30FB\u822A\u901F +20%",
      en: "+32% Plunder Silver \xB7 +24% Cannon Dmg \xB7 +20% Speed"
    },
    plunderBonus: 0.32,
    cannonDmgBonus: 0.24,
    speedBonus: 0.2
  },
  // =========================================================================
  // 7. LONGBEI CITY (龍北城 · shuntian) — 2 Reg, 2 Rare, 1 Super, 0 Leg
  // =========================================================================
  {
    id: "sun_erlang",
    rarity: "regular",
    icon: "\u2693",
    homePortId: "longbei",
    kingdom: "shuntian",
    cost: 135,
    name: { "zh-TW": "\u5B6B\u4E8C\u90CE", "zh-CN": "\u5B59\u4E8C\u90CE", en: "Sun Erlang" },
    title: { "zh-TW": "\u9F8D\u5317\u6E2F\u5F15\u6C34\u54E1", "zh-CN": "\u9F99\u5317\u6E2F\u5F15\u6C34\u5458", en: "Longbei Harbor Pilot" },
    role: { "zh-TW": "\u6697\u7901\u9818\u822A\u30FB\u898B\u7FD2\u8235\u624B", "zh-CN": "\u6697\u7901\u9886\u822A\u30FB\u89C1\u4E60\u8235\u624B", en: "Coastal Reef Pilot" },
    quote: {
      "zh-TW": "\u300C\u9F8D\u5317\u5916\u6D77\u6BCF\u9053\u6697\u6D41\u6211\u90FD\u9589\u8457\u773C\u8A8D\u5F97\uFF0C\u4FDD\u6E96\u4E00\u8DEF\u5E73\u9806\uFF01\u300D",
      "zh-CN": "\u300C\u9F99\u5317\u5916\u6D77\u6BCF\u9053\u6697\u6D41\u6211\u90FD\u95ED\u7740\u773C\u8BA4\u5F97\uFF0C\u4FDD\u51C6\u4E00\u8DEF\u5E73\u987A\uFF01\u300D",
      en: '"I know every undertow off Longbei blindfolded\u2014smooth sailing guaranteed!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +8%\u30FB\u8CA8\u8259 +3",
      "zh-CN": "\u822A\u901F +8%\u30FB\u8D27\u8231 +3",
      en: "+8% Sailing Speed \xB7 +3 Cargo Hold"
    },
    speedBonus: 0.08,
    holdBonus: 3
  },
  {
    id: "gu_tiedan",
    rarity: "regular",
    icon: "\u{1F6E1}\uFE0F",
    homePortId: "longbei",
    kingdom: "shuntian",
    cost: 165,
    name: { "zh-TW": "\u9867\u9435\u81BD", "zh-CN": "\u987E\u94C1\u80C6", en: "Gu Tiedan" },
    title: { "zh-TW": "\u9F8D\u5317\u57CE\u9632\u7532\u58EB", "zh-CN": "\u9F99\u5317\u57CE\u9632\u7532\u58EB", en: "Longbei Rampart Guard" },
    role: { "zh-TW": "\u8237\u7246\u76FE\u624B\u30FB\u9632\u79A6\u898B\u7FD2", "zh-CN": "\u8237\u5899\u76FE\u624B\u30FB\u9632\u5FA1\u89C1\u4E60", en: "Bulwark Shieldman" },
    quote: {
      "zh-TW": "\u300C\u7832\u5F48\u98DB\u4F86\u83AB\u614C\uFF0C\u8209\u76FE\u8B77\u4F4F\u9F8D\u9AA8\uFF0C\u54B1\u5011\u9806\u5929\u5175\u5F9E\u4E0D\u9000\u5F8C\u534A\u6B65\uFF01\u300D",
      "zh-CN": "\u300C\u70AE\u5F39\u98DE\u6765\u83AB\u614C\uFF0C\u4E3E\u76FE\u62A4\u4F4F\u9F99\u9AA8\uFF0C\u54B1\u4EEC\u987A\u5929\u5175\u4ECE\u4E0D\u9000\u540E\u534A\u6B65\uFF01\u300D",
      en: '"Hold steady when iron flies\u2014shield the keel and never yield half a pace!"'
    },
    perkLabel: {
      "zh-TW": "\u6E1B\u50B7 +8%",
      "zh-CN": "\u51CF\u4F24 +8%",
      en: "+8% Damage Reduction"
    },
    dmgReduction: 0.08
  },
  {
    id: "fang_jinghai",
    rarity: "rare",
    icon: "\u{1F3EF}",
    homePortId: "longbei",
    kingdom: "shuntian",
    cost: 340,
    name: { "zh-TW": "\u65B9\u975C\u6D77", "zh-CN": "\u65B9\u9759\u6D77", en: "Fang Jinghai" },
    title: { "zh-TW": "\u9F8D\u5317\u6C34\u5E2B\u53C3\u8ECD", "zh-CN": "\u9F99\u5317\u6C34\u5E08\u53C2\u519B", en: "Longbei Naval Aide-de-Camp" },
    role: { "zh-TW": "\u8266\u968A\u7D71\u7C4C\u30FB\u5168\u80FD\u526F\u5B98", "zh-CN": "\u8230\u961F\u7EDF\u7B79\u30FB\u5168\u80FD\u526F\u5B98", en: "Fleet Logistics Officer" },
    quote: {
      "zh-TW": "\u300C\u5317\u7586\u8ECD\u9700\u8207\u706B\u7832\u8ABF\u5EA6\u7686\u6709\u7AE0\u6CD5\uFF0C\u4E95\u7136\u6709\u5E8F\u65B9\u80FD\u767E\u6230\u4E0D\u6B86\u3002\u300D",
      "zh-CN": "\u300C\u5317\u7586\u519B\u9700\u4E0E\u706B\u70AE\u8C03\u5EA6\u7686\u6709\u7AE0\u6CD5\uFF0C\u4E95\u7136\u6709\u5E8F\u65B9\u80FD\u767E\u6218\u4E0D\u6B86\u3002\u300D",
      en: '"Orderly supply and disciplined broadsides win every campaign on the northern frontier."'
    },
    perkLabel: {
      "zh-TW": "\u8CA8\u8259 +7\u30FB\u88DD\u586B\u901F\u5EA6 +12%",
      "zh-CN": "\u8D27\u8231 +7\u30FB\u88C5\u586B\u901F\u5EA6 +12%",
      en: "+7 Cargo Hold \xB7 +12% Reload Speed"
    },
    holdBonus: 7,
    reloadBonus: 0.12
  },
  {
    id: "tang_xinghe",
    rarity: "rare",
    icon: "\u{1F525}",
    homePortId: "longbei",
    kingdom: "shuntian",
    cost: 380,
    name: { "zh-TW": "\u5510\u661F\u6CB3", "zh-CN": "\u5510\u661F\u6CB3", en: "Tang Xinghe" },
    title: { "zh-TW": "\u9F8D\u5317\u93AE\u5996\u6821\u5C09", "zh-CN": "\u9F99\u5317\u9547\u5996\u6821\u5C09", en: "Longbei Demon-Watch Captain" },
    role: { "zh-TW": "\u7834\u5996\u706B\u7832\u30FB\u524D\u7DDA\u526F\u5B98", "zh-CN": "\u7834\u5996\u706B\u70AE\u30FB\u524D\u7EBF\u526F\u5B98", en: "Frontline Anti-Demon Gunner" },
    quote: {
      "zh-TW": "\u300C\u5317\u6E9F\u5996\u8266\u7684\u5BD2\u7532\u6700\u6015\u707C\u71B1\u706B\u5F48\uFF0C\u770B\u6211\u4E00\u8F2A\u9F4A\u5C04\u71D2\u7A7F\u5996\u9727\uFF01\u300D",
      "zh-CN": "\u300C\u5317\u6E9F\u5996\u8230\u7684\u5BD2\u7532\u6700\u6015\u707C\u70ED\u706B\u5F39\uFF0C\u770B\u6211\u4E00\u8F6E\u9F50\u5C04\u70E7\u7A7F\u5996\u96FE\uFF01\u300D",
      en: '"Boreal demon hulls dread incandescent shot\u2014watch one salvo burn right through their frost!"'
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +16%\u30FB\u706B\u7832\u50B7\u5BB3 +12%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +16%\u30FB\u706B\u70AE\u4F24\u5BB3 +12%",
      en: "+16% Boss & Demon Dmg \xB7 +12% Cannon Dmg"
    },
    bossDmgBonus: 0.16,
    cannonDmgBonus: 0.12
  },
  {
    id: "di_longxiang",
    rarity: "super",
    icon: "\u{1F981}",
    homePortId: "longbei",
    kingdom: "shuntian",
    cost: 610,
    unlockReq: {
      kind: "quest_done",
      questId: "q_demon_hunt",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u5317\u6E9F\u93AE\u5996\u8ECD\u4EE4\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u5317\u6E9F\u9547\u5996\u519B\u4EE4\u300B",
        en: 'Complete Quest "Northern Demon-Quelling Writ"'
      }
    },
    name: { "zh-TW": "\u72C4\u9F8D\u7FD4", "zh-CN": "\u72C4\u9F99\u7FD4", en: "Di Longxiang" },
    title: { "zh-TW": "\u9806\u5929\u5317\u7586\u65AC\u5996\u7763\u7D71", "zh-CN": "\u987A\u5929\u5317\u7586\u65A9\u5996\u7763\u7EDF", en: "Shuntian Northern Demon-Bane Provost" },
    role: { "zh-TW": "\u93AE\u5996\u5927\u5C07\u30FB\u91CD\u7832\u540D\u5C07", "zh-CN": "\u9547\u5996\u5927\u5C06\u30FB\u91CD\u70AE\u540D\u5C06", en: "Imperial Demon-Quelling Commander" },
    quote: {
      "zh-TW": "\u300C\u89AA\u624B\u64CA\u6C89\u5317\u6E9F\u5996\u8266\u7684\u52C7\u5C07\uFF0C\u9F8D\u5317\u7CBE\u92B3\u706B\u7832\u9858\u70BA\u4F60\u6548\u529B\u5230\u5E95\uFF01\u300D",
      "zh-CN": "\u300C\u4EB2\u624B\u51FB\u6C89\u5317\u6E9F\u5996\u8230\u7684\u52C7\u5C06\uFF0C\u9F99\u5317\u7CBE\u9510\u706B\u70AE\u613F\u4E3A\u4F60\u6548\u529B\u5230\u5E95\uFF01\u300D",
      en: '"A captain who sinks Boreal demon warships commands the loyalty of Longbei\u2019s finest gunners!"'
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +24%\u30FB\u706B\u7832\u50B7\u5BB3 +18%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +24%\u30FB\u706B\u70AE\u4F24\u5BB3 +18%",
      en: "+24% Boss & Demon Dmg \xB7 +18% Cannon Dmg"
    },
    bossDmgBonus: 0.24,
    cannonDmgBonus: 0.18
  },
  // =========================================================================
  // 8. SWORD-TIDE ISLE (劍潮島 · shuntian) — 2 Reg, 1 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "lin_jianer",
    rarity: "regular",
    icon: "\u{1F5E1}\uFE0F",
    homePortId: "jianchao",
    kingdom: "shuntian",
    cost: 155,
    name: { "zh-TW": "\u6797\u528D\u5152", "zh-CN": "\u6797\u5251\u513F", en: "Lin Jian\u2019er" },
    title: { "zh-TW": "\u9D9A\u5DBC\u807D\u528D\u5F1F\u5B50", "zh-CN": "\u9E57\u5C7F\u542C\u5251\u5F1F\u5B50", en: "Osprey Islet Sword-Listening Disciple" },
    role: { "zh-TW": "\u528D\u6C23\u50AC\u8A23\u30FB\u6B66\u5B78\u898B\u7FD2", "zh-CN": "\u5251\u6C14\u50AC\u8BC0\u30FB\u6B66\u5B66\u89C1\u4E60", en: "Sword-Qi Acolyte" },
    quote: {
      "zh-TW": "\u300C\u6BCF\u65E5\u5728\u528D\u6F6E\u7901\u807D\u6D6A\u7DF4\u528D\uFF0C\u904B\u6C23\u884C\u529F\u81EA\u7136\u6BD4\u5E38\u4EBA\u5FEB\u4E0A\u4E00\u7C4C\uFF01\u300D",
      "zh-CN": "\u300C\u6BCF\u65E5\u5728\u5251\u6F6E\u7901\u542C\u6D6A\u7EC3\u5251\uFF0C\u8FD0\u6C14\u884C\u529F\u81EA\u7136\u6BD4\u5E38\u4EBA\u5FEB\u4E0A\u4E00\u7B79\uFF01\u300D",
      en: '"Training beside the singing reefs of Sword-Tide sharpens one\u2019s qi recovery!"'
    },
    perkLabel: {
      "zh-TW": "\u7D55\u5B78\u51B7\u537B -9%",
      "zh-CN": "\u7EDD\u5B66\u51B7\u5374 -9%",
      en: "-9% Sect Skill Cooldown"
    },
    skillCdBonus: 0.09
  },
  {
    id: "mo_cangsong",
    rarity: "regular",
    icon: "\u{1F30A}",
    homePortId: "jianchao",
    kingdom: "shuntian",
    cost: 175,
    name: { "zh-TW": "\u83AB\u84BC\u677E", "zh-CN": "\u83AB\u82CD\u677E", en: "Mo Cangsong" },
    title: { "zh-TW": "\u528D\u6F6E\u5B64\u5DBC\u5B88\u7891\u4EBA", "zh-CN": "\u5251\u6F6E\u5B64\u5C7F\u5B88\u7891\u4EBA", en: "Sword-Tide Stele Keeper" },
    role: { "zh-TW": "\u53E4\u9663\u8B77\u8266\u30FB\u898B\u7FD2\u8B77\u6CD5", "zh-CN": "\u53E4\u9635\u62A4\u8230\u30FB\u89C1\u4E60\u62A4\u6CD5", en: "Ancient Ward Custodian" },
    quote: {
      "zh-TW": "\u300C\u53E4\u528D\u7891\u93AE\u6D77\u767E\u5E74\uFF0C\u501F\u5176\u9918\u97FB\u8B77\u8239\uFF0C\u5340\u5340\u7832\u706B\u4F55\u8DB3\u61FC\u54C9\u3002\u300D",
      "zh-CN": "\u300C\u53E4\u5251\u7891\u9547\u6D77\u767E\u5E74\uFF0C\u501F\u5176\u4F59\u97F5\u62A4\u8239\uFF0C\u533A\u533A\u70AE\u706B\u4F55\u8DB3\u60E7\u54C9\u3002\u300D",
      en: '"The ancient sword stele has calmed these tides for centuries\u2014its aura will steady our hull."'
    },
    perkLabel: {
      "zh-TW": "\u6E1B\u50B7 +7%\u30FB\u706B\u7832\u50B7\u5BB3 +6%",
      "zh-CN": "\u51CF\u4F24 +7%\u30FB\u706B\u70AE\u4F24\u5BB3 +6%",
      en: "+7% Damage Reduction \xB7 +6% Cannon Damage"
    },
    dmgReduction: 0.07,
    cannonDmgBonus: 0.06
  },
  {
    id: "ye_guchen",
    rarity: "rare",
    icon: "\u2694\uFE0F",
    homePortId: "jianchao",
    kingdom: "shuntian",
    cost: 375,
    name: { "zh-TW": "\u8449\u5B64\u5875", "zh-CN": "\u53F6\u5B64\u5C18", en: "Ye Guchen" },
    title: { "zh-TW": "\u8700\u5C71\u5916\u9580\u528D\u5BA2", "zh-CN": "\u8700\u5C71\u5916\u95E8\u5251\u5BA2", en: "Mount Shu Outer-Hall Swordsman" },
    role: { "zh-TW": "\u5FA1\u98A8\u7834\u6575\u30FB\u528D\u9053\u526F\u5B98", "zh-CN": "\u5FA1\u98CE\u7834\u654C\u30FB\u5251\u9053\u526F\u5B98", en: "Wind-Cleaving Duelist" },
    quote: {
      "zh-TW": "\u300C\u528D\u610F\u8CAB\u5165\u8239\u7832\uFF0C\u5982\u9577\u8679\u8CAB\u65E5\uFF1B\u51FA\u62DB\u8981\u5FEB\uFF0C\u6536\u62DB\u8981\u72E0\u3002\u300D",
      "zh-CN": "\u300C\u5251\u610F\u8D2F\u5165\u8239\u70AE\uFF0C\u5982\u957F\u8679\u8D2F\u65E5\uFF1B\u51FA\u62DB\u8981\u5FEB\uFF0C\u6536\u62DB\u8981\u72E0\u3002\u300D",
      en: '"Channel sword intent through the gunports\u2014strike like a comet, finish clean."'
    },
    perkLabel: {
      "zh-TW": "\u7D55\u5B78\u51B7\u537B -15%\u30FB\u706B\u7832\u50B7\u5BB3 +13%",
      "zh-CN": "\u7EDD\u5B66\u51B7\u5374 -15%\u30FB\u706B\u70AE\u4F24\u5BB3 +13%",
      en: "-15% Skill Cooldown \xB7 +13% Cannon Damage"
    },
    skillCdBonus: 0.15,
    cannonDmgBonus: 0.13
  },
  {
    id: "chu_yunhai",
    rarity: "super",
    icon: "\u{1F985}",
    homePortId: "jianchao",
    kingdom: "shuntian",
    cost: 530,
    unlockReq: {
      kind: "wonders_min",
      count: 2,
      label: {
        "zh-TW": "\u63A2\u7D22\u767C\u73FE\u81F3\u5C11 2 \u5EA7\u842C\u6D0B\u5947\u89C0",
        "zh-CN": "\u63A2\u7D22\u53D1\u73B0\u81F3\u5C11 2 \u5EA7\u4E07\u6D0B\u5947\u89C2",
        en: "Discover at least 2 Sea Wonders"
      }
    },
    name: { "zh-TW": "\u695A\u96F2\u6D77", "zh-CN": "\u695A\u4E91\u6D77", en: "Chu Yunhai" },
    title: { "zh-TW": "\u9D9A\u5DBC\u89C0\u6F6E\u528D\u58EB", "zh-CN": "\u9E57\u5C7F\u89C2\u6F6E\u5251\u58EB", en: "Tide-Watcher Swordsman of Osprey Islet" },
    role: { "zh-TW": "\u5947\u89C0\u5DE1\u822A\u30FB\u75BE\u98A8\u540D\u5C07", "zh-CN": "\u5947\u89C2\u5DE1\u822A\u30FB\u75BE\u98CE\u540D\u5C06", en: "Explorer-Duelist of the Outer Reefs" },
    quote: {
      "zh-TW": "\u300C\u552F\u6709\u89AA\u773C\u898B\u904E\u842C\u6D0B\u5947\u89C0\u4E4B\u4EBA\uFF0C\u65B9\u77E5\u6D77\u5929\u4E4B\u95CA\u8207\u528D\u9053\u4E4B\u6975\uFF01\u300D",
      "zh-CN": "\u300C\u552F\u6709\u4EB2\u773C\u89C1\u8FC7\u4E07\u6D0B\u5947\u89C2\u4E4B\u4EBA\uFF0C\u65B9\u77E5\u6D77\u5929\u4E4B\u9614\u4E0E\u5251\u9053\u4E4B\u6781\uFF01\u300D",
      en: '"Only those who have beheld the Sea Wonders truly grasp the boundless edge of the sword!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +17%\u30FB\u7D55\u5B78\u51B7\u537B -19%",
      "zh-CN": "\u822A\u901F +17%\u30FB\u7EDD\u5B66\u51B7\u5374 -19%",
      en: "+17% Sailing Speed \xB7 -19% Skill Cooldown"
    },
    speedBonus: 0.17,
    skillCdBonus: 0.19
  },
  {
    id: "dugu_jianchao",
    rarity: "legendary",
    icon: "\u{1F31F}",
    homePortId: "jianchao",
    kingdom: "shuntian",
    cost: 860,
    unlockReq: {
      kind: "quest_done",
      questId: "q_discover_jianchao",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u5C0B\u8A2A\u528D\u6F6E\u5B64\u5DBC\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u5BFB\u8BBF\u5251\u6F6E\u5B64\u5C7F\u300B",
        en: 'Complete Quest "Chart Sword-Tide Isle"'
      }
    },
    name: { "zh-TW": "\u7368\u5B64\u528D\u6F6E", "zh-CN": "\u72EC\u5B64\u5251\u6F6E", en: "Dugu Jianchao" },
    title: { "zh-TW": "\u528D\u6F6E\u96B1\u8056\u30FB\u842C\u528D\u6B78\u5B97", "zh-CN": "\u5251\u6F6E\u9690\u5723\u30FB\u4E07\u5251\u5F52\u5B97", en: "Hermit Sword-Saint of Sword-Tide" },
    role: { "zh-TW": "\u5B64\u5DBC\u528D\u5C0A\u30FB\u50B3\u5947\u5B97\u5E2B", "zh-CN": "\u5B64\u5C7F\u5251\u5C0A\u30FB\u4F20\u5947\u5B97\u5E08", en: "Legendary Blade-Tide Sage" },
    quote: {
      "zh-TW": "\u300C\u767E\u5E74\u4F86\u80FD\u7E6A\u51FA\u9D9A\u5DBC\u6D77\u5716\u800C\u4F86\u8005\u5BE5\u5BE5\u7121\u5E7E\u2014\u2014\u4F60\uFF0C\u503C\u5F97\u6211\u518D\u51FA\u6C5F\u6E56\uFF01\u300D",
      "zh-CN": "\u300C\u767E\u5E74\u6765\u80FD\u7ED8\u51FA\u9E57\u5C7F\u6D77\u56FE\u800C\u6765\u8005\u5BE5\u5BE5\u65E0\u51E0\u2014\u2014\u4F60\uFF0C\u503C\u5F97\u6211\u518D\u51FA\u6C5F\u6E56\uFF01\u300D",
      en: '"In a century, few have charted Osprey Islet and reached my shore\u2014you alone are worth returning to the sea for!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +25%\u30FB\u88DD\u586B\u901F\u5EA6 +24%\u30FB\u7D55\u5B78\u51B7\u537B -24%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +25%\u30FB\u88C5\u586B\u901F\u5EA6 +24%\u30FB\u7EDD\u5B66\u51B7\u5374 -24%",
      en: "+25% Cannon Dmg \xB7 +24% Reload Speed \xB7 -24% Skill CD"
    },
    cannonDmgBonus: 0.25,
    reloadBonus: 0.24,
    skillCdBonus: 0.24
  },
  // =========================================================================
  // 9. SHADOW-COIN ISLE (影錢島 · republic) — 2 Reg, 1 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: "wu_suanpan",
    rarity: "regular",
    icon: "\u{1F4B0}",
    homePortId: "yingqian",
    kingdom: "republic",
    cost: 130,
    name: { "zh-TW": "\u5433\u6697\u7B97", "zh-CN": "\u5434\u6697\u7B97", en: "Wu Ansuan" },
    title: { "zh-TW": "\u5F71\u9322\u591C\u5E02\u7259\u4EBA", "zh-CN": "\u5F71\u94B1\u591C\u5E02\u7259\u4EBA", en: "Shadow-Coin Night Broker" },
    role: { "zh-TW": "\u9ED1\u5E02\u8B70\u50F9\u30FB\u5546\u52D9\u898B\u7FD2", "zh-CN": "\u9ED1\u5E02\u8BAE\u4EF7\u30FB\u5546\u52A1\u89C1\u4E60", en: "Shadow Market Middleman" },
    quote: {
      "zh-TW": "\u300C\u5929\u9ED1\u4EE5\u5F8C\u7684\u6210\u4EA4\u50F9\uFF0C\u53EF\u6BD4\u767D\u5929\u5B98\u5E02\u9AD8\u51FA\u6574\u6574\u4E00\u6210\u5462\uFF01\u300D",
      "zh-CN": "\u300C\u5929\u9ED1\u4EE5\u540E\u7684\u6210\u4EA4\u4EF7\uFF0C\u53EF\u6BD4\u767D\u5929\u5B98\u5E02\u9AD8\u51FA\u6574\u6574\u4E00\u6210\u5462\uFF01\u300D",
      en: '"Prices after nightfall always beat the daytime guild boards by a tidy margin!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +8%\u30FB\u6253\u6488\u52AB\u63A0 +6%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +8%\u30FB\u6253\u635E\u52AB\u63A0 +6%",
      en: "+8% Trade Sell Price \xB7 +6% Plunder Silver"
    },
    tradeSellBonus: 0.08,
    plunderBonus: 0.06
  },
  {
    id: "mei_yingsha",
    rarity: "regular",
    icon: "\u{1F3AD}",
    homePortId: "yingqian",
    kingdom: "republic",
    cost: 160,
    name: { "zh-TW": "\u6885\u5F71\u7D17", "zh-CN": "\u6885\u5F71\u7EB1", en: "Mei Yingsha" },
    title: { "zh-TW": "\u8FF7\u9727\u4FE1\u4F7F", "zh-CN": "\u8FF7\u96FE\u4FE1\u4F7F", en: "Mist-Veiled Courier" },
    role: { "zh-TW": "\u6697\u7DDA\u50B3\u8A0A\u30FB\u75BE\u822A\u898B\u7FD2", "zh-CN": "\u6697\u7EBF\u4F20\u8BAF\u30FB\u75BE\u822A\u89C1\u4E60", en: "Covert Despatch Runner" },
    quote: {
      "zh-TW": "\u300C\u501F\u5F71\u9322\u5CF6\u7684\u8584\u9727\u63A9\u8B77\uFF0C\u7121\u8072\u7121\u606F\u4FBF\u80FD\u7529\u958B\u6240\u6709\u8FFD\u5175\u3002\u300D",
      "zh-CN": "\u300C\u501F\u5F71\u94B1\u5C9B\u7684\u8584\u96FE\u63A9\u62A4\uFF0C\u65E0\u58F0\u65E0\u606F\u4FBF\u80FD\u7529\u5F00\u6240\u6709\u8FFD\u5175\u3002\u300D",
      en: '"Slip into Shadow-Coin\u2019s fog banks and leave every pursuer grasping at air."'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +8%\u30FB\u7D55\u5B78\u51B7\u537B -6%",
      "zh-CN": "\u822A\u901F +8%\u30FB\u7EDD\u5B66\u51B7\u5374 -6%",
      en: "+8% Sailing Speed \xB7 -6% Skill Cooldown"
    },
    speedBonus: 0.08,
    skillCdBonus: 0.06
  },
  {
    id: "shi_jinling",
    rarity: "rare",
    icon: "\u{1F48E}",
    homePortId: "yingqian",
    kingdom: "republic",
    cost: 350,
    name: { "zh-TW": "\u53F2\u91D1\u9234", "zh-CN": "\u53F2\u91D1\u94C3", en: "Shi Jinling" },
    title: { "zh-TW": "\u5F71\u9322\u79D8\u5EAB\u9451\u5BF6\u5E2B", "zh-CN": "\u5F71\u94B1\u79D8\u5E93\u9274\u5B9D\u5E08", en: "Shadow-Coin Vault Appraiser" },
    role: { "zh-TW": "\u5947\u73CD\u4F30\u50F9\u30FB\u8CA1\u5BF6\u526F\u5B98", "zh-CN": "\u5947\u73CD\u4F30\u4EF7\u30FB\u8D22\u5B9D\u526F\u5B98", en: "Relic & Salvage Appraiser" },
    quote: {
      "zh-TW": "\u300C\u5225\u4EBA\u7576\u6210\u5EE2\u9435\u6C89\u6728\u7684\u6771\u897F\uFF0C\u5728\u6211\u773C\u88E1\u5168\u662F\u50F9\u503C\u9023\u57CE\u7684\u53E4\u6D77\u73CD\u5BF6\uFF01\u300D",
      "zh-CN": "\u300C\u522B\u4EBA\u5F53\u6210\u5E9F\u94C1\u6C89\u6728\u7684\u4E1C\u897F\uFF0C\u5728\u6211\u773C\u91CC\u5168\u662F\u4EF7\u503C\u8FDE\u57CE\u7684\u53E4\u6D77\u73CD\u5B9D\uFF01\u300D",
      en: '"What others toss aside as driftwood, I appraise as priceless relics of the sunken age!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +14%\u30FB\u6253\u6488\u52AB\u63A0 +18%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +14%\u30FB\u6253\u635E\u52AB\u63A0 +18%",
      en: "+14% Trade Sell Price \xB7 +18% Plunder Silver"
    },
    tradeSellBonus: 0.14,
    plunderBonus: 0.18
  },
  {
    id: "luo_yinjin",
    rarity: "super",
    icon: "\u{1F3E6}",
    homePortId: "yingqian",
    kingdom: "republic",
    cost: 510,
    unlockReq: {
      kind: "port_invest",
      portId: "jinding",
      minLevel: 2,
      label: {
        "zh-TW": "\u65BC\u91D1\u9F0E\u5CF6\u6295\u8CC7\u9054 2 \u7D1A",
        "zh-CN": "\u4E8E\u91D1\u9F0E\u5C9B\u6295\u8D44\u8FBE 2 \u7EA7",
        en: "Invest Jinding Island to Level 2"
      }
    },
    name: { "zh-TW": "\u7F85\u96B1\u91D1", "zh-CN": "\u7F57\u9690\u91D1", en: "Luo Yinjin" },
    title: { "zh-TW": "\u5F71\u9322\u5730\u4E0B\u9280\u838A\u4E3B", "zh-CN": "\u5F71\u94B1\u5730\u4E0B\u94F6\u5E84\u4E3B", en: "Master of the Shadow-Coin Clearinghouse" },
    role: { "zh-TW": "\u6697\u5E33\u8ABF\u5EA6\u30FB\u5546\u904B\u540D\u5C07", "zh-CN": "\u6697\u8D26\u8C03\u5EA6\u30FB\u5546\u8FD0\u540D\u5C06", en: "Shadow-Ledger Financier" },
    quote: {
      "zh-TW": "\u300C\u91D1\u9F0E\u660E\u5E33\u3001\u5F71\u9322\u6697\u5EAB\u2014\u2014\u4F60\u65E2\u5DF2\u5165\u80A1\u91D1\u9F0E\uFF0C\u9019\u5F35\u5F71\u9322\u91D1\u5951\u4FBF\u6B78\u4F60\u638C\u7BA1\uFF01\u300D",
      "zh-CN": "\u300C\u91D1\u9F0E\u660E\u8D26\u3001\u5F71\u94B1\u6697\u5E93\u2014\u2014\u4F60\u65E2\u5DF2\u5165\u80A1\u91D1\u9F0E\uFF0C\u8FD9\u5F20\u5F71\u94B1\u91D1\u5951\u4FBF\u5F52\u4F60\u638C\u7BA1\uFF01\u300D",
      en: '"Jinding holds the open ledger; Shadow-Coin holds the hidden vault\u2014now both answer to you!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +19%\u30FB\u6253\u6488\u52AB\u63A0 +22%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +19%\u30FB\u6253\u635E\u52AB\u63A0 +22%",
      en: "+19% Trade Sell Price \xB7 +22% Plunder Silver"
    },
    tradeSellBonus: 0.19,
    plunderBonus: 0.22
  },
  {
    id: "wan_qianying",
    rarity: "legendary",
    icon: "\u{1F0CF}",
    homePortId: "yingqian",
    kingdom: "republic",
    cost: 840,
    unlockReq: {
      kind: "quest_done",
      questId: "q_discover_yingqian",
      label: {
        "zh-TW": "\u5B8C\u6210\u59D4\u8A17\u300A\u63A2\u52D8\u5F71\u9322\u8FF7\u5CF6\u300B",
        "zh-CN": "\u5B8C\u6210\u59D4\u6258\u300A\u63A2\u52D8\u5F71\u94B1\u8FF7\u5C9B\u300B",
        en: 'Complete Quest "Survey Shadow-Coin Isle"'
      }
    },
    name: { "zh-TW": "\u842C\u5343\u5F71", "zh-CN": "\u4E07\u5343\u5F71", en: "Wan Qianying" },
    title: { "zh-TW": "\u5F71\u9322\u5CF6\u4E3B\u30FB\u7121\u5F71\u8CA1\u795E", "zh-CN": "\u5F71\u94B1\u5C9B\u4E3B\u30FB\u65E0\u5F71\u8D22\u795E", en: "Phantom Lord of Shadow-Coin Isle" },
    role: { "zh-TW": "\u79D8\u5CF6\u4E4B\u4E3B\u30FB\u50B3\u5947\u5947\u5546", "zh-CN": "\u79D8\u5C9B\u4E4B\u4E3B\u30FB\u4F20\u5947\u5947\u5546", en: "Legendary Phantom Financier" },
    quote: {
      "zh-TW": "\u300C\u4E16\u4EBA\u7686\u77E5\u91D1\u9F0E\u5BCC\u7532\u5929\u4E0B\uFF0C\u537B\u4E0D\u77E5\u5F71\u9322\u79D8\u5EAB\u624D\u662F\u842C\u6D0B\u771F\u6B63\u7684\u91D1\u8108\uFF01\u300D",
      "zh-CN": "\u300C\u4E16\u4EBA\u7686\u77E5\u91D1\u9F0E\u5BCC\u7532\u5929\u4E0B\uFF0C\u5374\u4E0D\u77E5\u5F71\u94B1\u79D8\u5E93\u624D\u662F\u4E07\u6D0B\u771F\u6B63\u7684\u91D1\u8109\uFF01\u300D",
      en: '"All the world praises Jinding\u2019s wealth, yet Shadow-Coin\u2019s hidden vault is the true artery of the Myriad Sea!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +26%\u30FB\u6253\u6488\u52AB\u63A0 +28%\u30FB\u822A\u901F +20%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +26%\u30FB\u6253\u635E\u52AB\u63A0 +28%\u30FB\u822A\u901F +20%",
      en: "+26% Trade Sell \xB7 +28% Plunder \xB7 +20% Speed"
    },
    tradeSellBonus: 0.26,
    plunderBonus: 0.28,
    speedBonus: 0.2
  },
  // =========================================================================
  // 10. FENGBEI CITY (峰北市 · changfeng) — 2 Reg, 2 Rare, 0 Super, 1 Leg
  // =========================================================================
  {
    id: "zheng_huoyao",
    rarity: "regular",
    icon: "\u{1F9E8}",
    homePortId: "fengbei",
    kingdom: "changfeng",
    cost: 150,
    name: { "zh-TW": "\u912D\u706B\u85E5", "zh-CN": "\u90D1\u706B\u836F", en: "Zheng Huoyao" },
    title: { "zh-TW": "\u5CF0\u5317\u7926\u5834\u7206\u7834\u624B", "zh-CN": "\u5CF0\u5317\u77FF\u573A\u7206\u7834\u624B", en: "Fengbei Quarry Blaster" },
    role: { "zh-TW": "\u7CBE\u7149\u706B\u85E5\u30FB\u7832\u8853\u898B\u7FD2", "zh-CN": "\u7CBE\u70BC\u706B\u836F\u30FB\u70AE\u672F\u89C1\u4E60", en: "Powder-Mill Gunner" },
    quote: {
      "zh-TW": "\u300C\u5CF0\u5317\u785D\u77F3\u63D0\u7D14\u4E09\u904D\uFF0C\u88DD\u9032\u8239\u7832\u88E1\u8072\u9707\u5341\u91CC\uFF01\u300D",
      "zh-CN": "\u300C\u5CF0\u5317\u785D\u77F3\u63D0\u7EAF\u4E09\u904D\uFF0C\u88C5\u8FDB\u8239\u70AE\u91CC\u58F0\u9707\u5341\u91CC\uFF01\u300D",
      en: '"Triple-refined Fengbei saltpeter makes every broadside roar ten leagues across the waves!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +9%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +9%",
      en: "+9% Cannon Damage"
    },
    cannonDmgBonus: 0.09
  },
  {
    id: "zhou_datie",
    rarity: "regular",
    icon: "\u2692\uFE0F",
    homePortId: "fengbei",
    kingdom: "changfeng",
    cost: 180,
    name: { "zh-TW": "\u5468\u6253\u9435", "zh-CN": "\u5468\u6253\u94C1", en: "Zhou Datie" },
    title: { "zh-TW": "\u5CF0\u5317\u8239\u5EE0\u9435\u5320", "zh-CN": "\u5CF0\u5317\u8239\u5382\u94C1\u5320", en: "Fengbei Forge Blacksmith" },
    role: { "zh-TW": "\u8239\u9AD4\u52A0\u56FA\u30FB\u5DE5\u9020\u898B\u7FD2", "zh-CN": "\u8239\u4F53\u52A0\u56FA\u30FB\u5DE5\u9020\u89C1\u4E60", en: "Hull-Plating Smith" },
    quote: {
      "zh-TW": "\u300C\u591A\u6253\u5E7E\u9846\u7384\u9435\u925A\u91D8\uFF0C\u6D6A\u518D\u6025\u3001\u7832\u518D\u5BC6\uFF0C\u8239\u8EAB\u4E5F\u4E0D\u6703\u6563\u67B6\uFF01\u300D",
      "zh-CN": "\u300C\u591A\u6253\u51E0\u9897\u7384\u94C1\u94C6\u9489\uFF0C\u6D6A\u518D\u6025\u3001\u70AE\u518D\u5BC6\uFF0C\u8239\u8EAB\u4E5F\u4E0D\u4F1A\u6563\u67B6\uFF01\u300D",
      en: '"Drive a few extra iron rivets into the ribs and the hull will shrug off storm and shot alike!"'
    },
    perkLabel: {
      "zh-TW": "\u6E1B\u50B7 +7%\u30FB\u6436\u4FEE\u56DE\u5FA9 +10%",
      "zh-CN": "\u51CF\u4F24 +7%\u30FB\u62A2\u4FEE\u56DE\u590D +10%",
      en: "+7% Damage Reduction \xB7 +10% Brace Heal"
    },
    dmgReduction: 0.07,
    braceHealBonus: 0.1
  },
  {
    id: "ouyang_zhu",
    rarity: "rare",
    icon: "\u{1F525}",
    homePortId: "fengbei",
    kingdom: "changfeng",
    cost: 345,
    name: { "zh-TW": "\u6B50\u967D\u9444", "zh-CN": "\u6B27\u9633\u94F8", en: "Ouyang Zhu" },
    title: { "zh-TW": "\u5CF0\u5317\u7384\u9435\u9444\u7832\u5E2B", "zh-CN": "\u5CF0\u5317\u7384\u94C1\u94F8\u70AE\u5E08", en: "Fengbei Master Cannon-Founder" },
    role: { "zh-TW": "\u91CD\u7832\u935B\u9020\u30FB\u5DE5\u9020\u526F\u5B98", "zh-CN": "\u91CD\u70AE\u953B\u9020\u30FB\u5DE5\u9020\u526F\u5B98", en: "Heavy Ordnance Founder" },
    quote: {
      "zh-TW": "\u300C\u597D\u92FC\u8981\u767E\u7149\uFF0C\u597D\u7832\u8981\u5343\u8A66\u2014\u2014\u7D93\u6211\u624B\u6821\u6E96\u7684\u7832\u819B\u7D55\u4E0D\u70B8\u819B\uFF01\u300D",
      "zh-CN": "\u300C\u597D\u94A2\u8981\u767E\u70BC\uFF0C\u597D\u70AE\u8981\u5343\u8BD5\u2014\u2014\u7ECF\u6211\u624B\u6821\u51C6\u7684\u70AE\u819B\u7EDD\u4E0D\u70B8\u819B\uFF01\u300D",
      en: '"Fold the steel a hundred times and proof every barrel\u2014my cannons never falter in battle!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +15%\u30FB\u88DD\u586B\u901F\u5EA6 +11%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +15%\u30FB\u88C5\u586B\u901F\u5EA6 +11%",
      en: "+15% Cannon Damage \xB7 +11% Reload Speed"
    },
    cannonDmgBonus: 0.15,
    reloadBonus: 0.11
  },
  {
    id: "lin_cangqiong",
    rarity: "rare",
    icon: "\u26A1",
    homePortId: "fengbei",
    kingdom: "changfeng",
    cost: 370,
    name: { "zh-TW": "\u6797\u84BC\u7A79", "zh-CN": "\u6797\u82CD\u7A79", en: "Lin Cangqiong" },
    title: { "zh-TW": "\u9739\u9742\u5802\u706B\u96F7\u5148\u92D2", "zh-CN": "\u9739\u96F3\u5802\u706B\u96F7\u5148\u950B", en: "Thunderbolt Hall Bombardier" },
    role: { "zh-TW": "\u9707\u5929\u96F7\u9663\u30FB\u7D55\u5B78\u526F\u5B98", "zh-CN": "\u9707\u5929\u96F7\u9635\u30FB\u7EDD\u5B66\u526F\u5B98", en: "Thunder-Blast Tactician" },
    quote: {
      "zh-TW": "\u300C\u9739\u9742\u5802\u7684\u706B\u96F7\u5F9E\u4E0D\u8B1B\u9053\u7406\u2014\u2014\u6575\u8266\u9760\u8FD1\u5341\u4E08\uFF0C\u4FBF\u6559\u5B83\u5316\u4F5C\u7159\u706B\uFF01\u300D",
      "zh-CN": "\u300C\u9739\u96F3\u5802\u7684\u706B\u96F7\u4ECE\u4E0D\u8BB2\u9053\u7406\u2014\u2014\u654C\u8230\u9760\u8FD1\u5341\u4E08\uFF0C\u4FBF\u6559\u5B83\u5316\u4F5C\u70DF\u706B\uFF01\u300D",
      en: '"Thunderbolt Hall bombs need no subtlety\u2014let any foe within ten lengths burst into sparks!"'
    },
    perkLabel: {
      "zh-TW": "\u7D55\u5B78\u51B7\u537B -15%\u30FB\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +16%",
      "zh-CN": "\u7EDD\u5B66\u51B7\u5374 -15%\u30FB\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +16%",
      en: "-15% Skill Cooldown \xB7 +16% Boss & Demon Dmg"
    },
    skillCdBonus: 0.15,
    bossDmgBonus: 0.16
  },
  {
    id: "lei_zhenyu",
    rarity: "legendary",
    icon: "\u{1F30B}",
    homePortId: "fengbei",
    kingdom: "changfeng",
    cost: 930,
    unlockReq: {
      kind: "demon_cores_min",
      count: 2,
      label: {
        "zh-TW": "\u6301\u6709\u81F3\u5C11 2 \u679A\u5BD2\u5317\u5996\u6838",
        "zh-CN": "\u6301\u6709\u81F3\u5C11 2 \u679A\u5BD2\u5317\u5996\u6838",
        en: "Possess at least 2 Boreal Demon Cores"
      }
    },
    name: { "zh-TW": "\u96F7\u9707\u5B87", "zh-CN": "\u96F7\u9707\u5B87", en: "Lei Zhenyu" },
    title: { "zh-TW": "\u9739\u9742\u5802\u4E3B\u30FB\u7149\u6838\u7832\u8056", "zh-CN": "\u9739\u96F3\u5802\u4E3B\u30FB\u70BC\u6838\u70AE\u5723", en: "Grandmaster of Thunderbolt Hall" },
    role: { "zh-TW": "\u5996\u6838\u706B\u5668\u30FB\u50B3\u5947\u7832\u795E", "zh-CN": "\u5996\u6838\u706B\u5668\u30FB\u4F20\u5947\u70AE\u795E", en: "Legendary Demon-Core Artificer" },
    quote: {
      "zh-TW": "\u300C\u96D9\u679A\u5BD2\u5317\u5996\u6838\u5165\u7210\uFF01\u4ECA\u65E5\u6211\u4FBF\u70BA\u4F60\u9444\u51FA\u9707\u61FE\u842C\u6D0B\u7684\u5929\u96F7\u6EC5\u5996\u7832\uFF01\u300D",
      "zh-CN": "\u300C\u53CC\u679A\u5BD2\u5317\u5996\u6838\u5165\u7089\uFF01\u4ECA\u65E5\u6211\u4FBF\u4E3A\u4F60\u94F8\u51FA\u9707\u6151\u4E07\u6D0B\u7684\u5929\u96F7\u706D\u5996\u70AE\uFF01\u300D",
      en: '"Two Boreal Demon Cores into the crucible! Today I forge thunder-cannons to shake the Myriad Sea!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +28%\u30FB\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +28%\u30FB\u88DD\u586B\u901F\u5EA6 +20%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +28%\u30FB\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +28%\u30FB\u88C5\u586B\u901F\u5EA6 +20%",
      en: "+28% Cannon Dmg \xB7 +28% Boss/Demon Dmg \xB7 +20% Reload"
    },
    cannonDmgBonus: 0.28,
    bossDmgBonus: 0.28,
    reloadBonus: 0.2
  },
  // =========================================================================
  // 11. SILVERCROSS TOWN (銀渡鎮 · shuntian) — 3 Reg, 1 Rare, 1 Super, 0 Leg
  // =========================================================================
  {
    id: "xu_duchuan",
    rarity: "regular",
    icon: "\u26F5",
    homePortId: "silvercross",
    kingdom: "shuntian",
    cost: 120,
    name: { "zh-TW": "\u5F90\u6E21\u8239", "zh-CN": "\u5F90\u6E21\u8239", en: "Xu Duchuan" },
    title: { "zh-TW": "\u9280\u6E21\u8001\u8244\u516C", "zh-CN": "\u94F6\u6E21\u8001\u8244\u516C", en: "Silvercross Ferryman" },
    role: { "zh-TW": "\u8FD1\u6D77\u64CD\u5E06\u30FB\u898B\u7FD2\u6C34\u624B", "zh-CN": "\u8FD1\u6D77\u64CD\u5E06\u30FB\u89C1\u4E60\u6C34\u624B", en: "Estuary Helmsman" },
    quote: {
      "zh-TW": "\u300C\u9280\u6E21\u93AE\u7684\u6F6E\u6C34\u65E9\u665A\u5169\u8D77\uFF0C\u9806\u8457\u6D6A\u5C16\u6ED1\u904E\u53BB\uFF0C\u7701\u529B\u53C8\u98DB\u5FEB\uFF01\u300D",
      "zh-CN": "\u300C\u94F6\u6E21\u9547\u7684\u6F6E\u6C34\u65E9\u665A\u4E24\u8D77\uFF0C\u987A\u7740\u6D6A\u5C16\u6ED1\u8FC7\u53BB\uFF0C\u7701\u529B\u53C8\u98DE\u5FEB\uFF01\u300D",
      en: '"Catch Silvercross\u2019s twin tides on the crest\u2014effortless and swift!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +7%\u30FB\u6436\u4FEE\u56DE\u5FA9 +8%",
      "zh-CN": "\u822A\u901F +7%\u30FB\u62A2\u4FEE\u56DE\u590D +8%",
      en: "+7% Sailing Speed \xB7 +8% Brace Heal"
    },
    speedBonus: 0.07,
    braceHealBonus: 0.08
  },
  {
    id: "ma_xiaoer",
    rarity: "regular",
    icon: "\u{1F9FA}",
    homePortId: "silvercross",
    kingdom: "shuntian",
    cost: 135,
    name: { "zh-TW": "\u99AC\u5C0F\u4E8C", "zh-CN": "\u9A6C\u5C0F\u4E8C", en: "Ma Xiao\u2019er" },
    title: { "zh-TW": "\u9280\u6E21\u9B5A\u5E02\u8173\u592B", "zh-CN": "\u94F6\u6E21\u9C7C\u5E02\u811A\u592B", en: "Silvercross Market Porter" },
    role: { "zh-TW": "\u5009\u5132\u7406\u8CA8\u30FB\u5546\u904B\u898B\u7FD2", "zh-CN": "\u4ED3\u50A8\u7406\u8D27\u30FB\u5546\u8FD0\u89C1\u4E60", en: "Deck Cargo Handler" },
    quote: {
      "zh-TW": "\u300C\u5225\u770B\u6211\u7626\uFF0C\u625B\u8CA8\u78BC\u7BB1\u4E00\u628A\u597D\u624B\uFF0C\u8239\u8259\u591A\u64E0\u51FA\u56DB\u683C\u4E0D\u6210\u554F\u984C\uFF01\u300D",
      "zh-CN": "\u300C\u522B\u770B\u6211\u7626\uFF0C\u625B\u8D27\u7801\u7BB1\u4E00\u628A\u597D\u624B\uFF0C\u8239\u8231\u591A\u6324\u51FA\u56DB\u683C\u4E0D\u6210\u95EE\u9898\uFF01\u300D",
      en: '"Don\u2019t let my frame fool you\u2014I can stack any hold to squeeze in four extra crates!"'
    },
    perkLabel: {
      "zh-TW": "\u8CA8\u8259 +4\u30FB\u8CE3\u8CA8\u6536\u76CA +6%",
      "zh-CN": "\u8D27\u8231 +4\u30FB\u5356\u8D27\u6536\u76CA +6%",
      en: "+4 Cargo Hold \xB7 +6% Trade Sell Price"
    },
    holdBonus: 4,
    tradeSellBonus: 0.06
  },
  {
    id: "song_qingyun",
    rarity: "regular",
    icon: "\u{1F941}",
    homePortId: "silvercross",
    kingdom: "shuntian",
    cost: 155,
    name: { "zh-TW": "\u5B8B\u9752\u96F2", "zh-CN": "\u5B8B\u9752\u4E91", en: "Song Qingyun" },
    title: { "zh-TW": "\u9280\u6E21\u5DE1\u6AA2\u9F13\u624B", "zh-CN": "\u94F6\u6E21\u5DE1\u68C0\u9F13\u624B", en: "Silvercross Patrol Drummer" },
    role: { "zh-TW": "\u6230\u9F13\u50AC\u88DD\u30FB\u7832\u8853\u898B\u7FD2", "zh-CN": "\u6218\u9F13\u50AC\u88C5\u30FB\u70AE\u672F\u89C1\u4E60", en: "Broadside Cadence Drummer" },
    quote: {
      "zh-TW": "\u300C\u549A\u549A\u4E09\u8072\u9F13\u9EDE\u8D77\uFF0C\u5F1F\u5144\u5011\u88DD\u5F48\u9EDE\u706B\u6574\u9F4A\u5283\u4E00\uFF01\u300D",
      "zh-CN": "\u300C\u549A\u549A\u4E09\u58F0\u9F13\u70B9\u8D77\uFF0C\u5F1F\u5144\u4EEC\u88C5\u5F39\u70B9\u706B\u6574\u9F50\u5212\u4E00\uFF01\u300D",
      en: '"Three strikes of the war drum and every gun crew loads and fires as one!"'
    },
    perkLabel: {
      "zh-TW": "\u88DD\u586B\u901F\u5EA6 +9%",
      "zh-CN": "\u88C5\u586B\u901F\u5EA6 +9%",
      en: "+9% Reload Speed"
    },
    reloadBonus: 0.09
  },
  {
    id: "qin_yuzhen",
    rarity: "rare",
    icon: "\u{1FAB6}",
    homePortId: "silvercross",
    kingdom: "shuntian",
    cost: 300,
    name: { "zh-TW": "\u79E6\u7389\u8C9E", "zh-CN": "\u79E6\u7389\u8D1E", en: "Qin Yuzhen" },
    title: { "zh-TW": "\u9280\u6E21\u5546\u884C\u5973\u638C\u6AC3", "zh-CN": "\u94F6\u6E21\u5546\u884C\u5973\u638C\u67DC", en: "Silvercross Guildmistress" },
    role: { "zh-TW": "\u56DB\u65B9\u5546\u8DEF\u30FB\u8CA8\u904B\u526F\u5B98", "zh-CN": "\u56DB\u65B9\u5546\u8DEF\u30FB\u8D27\u8FD0\u526F\u5B98", en: "Crossroads Trade Factor" },
    quote: {
      "zh-TW": "\u300C\u9280\u6E21\u93AE\u5C45\u56DB\u570B\u901A\u8862\uFF0C\u54EA\u5EA7\u6E2F\u7F3A\u8336\u7D72\u3001\u54EA\u88E1\u7F3A\u9435\u6599\uFF0C\u6211\u9589\u773C\u90FD\u7B97\u5F97\u6E05\uFF01\u300D",
      "zh-CN": "\u300C\u94F6\u6E21\u9547\u5C45\u56DB\u56FD\u901A\u8862\uFF0C\u54EA\u5EA7\u6E2F\u7F3A\u8336\u4E1D\u3001\u54EA\u91CC\u7F3A\u94C1\u6599\uFF0C\u6211\u95ED\u773C\u90FD\u7B97\u5F97\u6E05\uFF01\u300D",
      en: '"Silvercross sits at the crossroads of all four kingdoms\u2014I know every shortage before the merchants do!"'
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +13%\u30FB\u8CA8\u8259 +8",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +13%\u30FB\u8D27\u8231 +8",
      en: "+13% Trade Sell Price \xB7 +8 Cargo Hold"
    },
    tradeSellBonus: 0.13,
    holdBonus: 8
  },
  {
    id: "shen_xunbao",
    rarity: "super",
    icon: "\u{1F5FA}\uFE0F",
    homePortId: "silvercross",
    kingdom: "shuntian",
    cost: 490,
    unlockReq: {
      kind: "treasures_min",
      count: 1,
      label: {
        "zh-TW": "\u6210\u529F\u767C\u6398\u81F3\u5C11 1 \u8655\u79D8\u5BF6\u85CF\u5BF6\u5716",
        "zh-CN": "\u6210\u529F\u53D1\u6398\u81F3\u5C11 1 \u5904\u79D8\u5B9D\u85CF\u5B9D\u56FE",
        en: "Excavate at least 1 Treasure Map Hoard"
      }
    },
    name: { "zh-TW": "\u6C88\u5C0B\u5BF6", "zh-CN": "\u6C88\u5BFB\u5B9D", en: "Shen Xunbao" },
    title: { "zh-TW": "\u9280\u6E21\u53E4\u6D77\u52D8\u63A2\u5BB6", "zh-CN": "\u94F6\u6E21\u53E4\u6D77\u52D8\u63A2\u5BB6", en: "Silvercross Ancient-Sea Cartographer" },
    role: { "zh-TW": "\u85CF\u5BF6\u5C0B\u8E64\u30FB\u63A2\u96AA\u540D\u5C07", "zh-CN": "\u85CF\u5B9D\u5BFB\u8E2A\u30FB\u63A2\u9669\u540D\u5C06", en: "Master Treasure-Chart Navigator" },
    quote: {
      "zh-TW": "\u300C\u80FD\u89E3\u958B\u7B2C\u4E00\u4EFD\u842C\u6D0B\u85CF\u5BF6\u5716\u7684\u8239\u9577\uFF0C\u624D\u61C2\u6211\u9019\u672C\u53E4\u6D77\u6C89\u8239\u9304\u7684\u50F9\u503C\uFF01\u300D",
      "zh-CN": "\u300C\u80FD\u89E3\u5F00\u7B2C\u4E00\u4EFD\u4E07\u6D0B\u85CF\u5B9D\u56FE\u7684\u8239\u957F\uFF0C\u624D\u61C2\u6211\u8FD9\u672C\u53E4\u6D77\u6C89\u8239\u5F55\u7684\u4EF7\u503C\uFF01\u300D",
      en: '"A captain who cracks their first treasure map knows the true worth of my sunken-fleet charts!"'
    },
    perkLabel: {
      "zh-TW": "\u6253\u6488\u52AB\u63A0 +24%\u30FB\u822A\u901F +16%",
      "zh-CN": "\u6253\u635E\u52AB\u63A0 +24%\u30FB\u822A\u901F +16%",
      en: "+24% Plunder Silver \xB7 +16% Sailing Speed"
    },
    plunderBonus: 0.24,
    speedBonus: 0.16
  },
  // =========================================================================
  // 12. SHERAN COVE (蛇蚺渡 · changfeng) — 3 Reg, 1 Rare, 0 Super, 1 Leg
  // =========================================================================
  {
    id: "a_man_hunter",
    rarity: "regular",
    icon: "\u{1F40D}",
    homePortId: "sheran",
    kingdom: "changfeng",
    cost: 140,
    name: { "zh-TW": "\u86C7\u6E21\u963F\u883B", "zh-CN": "\u86C7\u6E21\u963F\u86EE", en: "Sheran Aman" },
    title: { "zh-TW": "\u86C7\u86BA\u6E21\u6355\u86DF\u624B", "zh-CN": "\u86C7\u86BA\u6E21\u6355\u86DF\u624B", en: "Sheran Sea-Serpent Tracker" },
    role: { "zh-TW": "\u5DE8\u7378\u7375\u624B\u30FB\u6297\u5996\u898B\u7FD2", "zh-CN": "\u5DE8\u517D\u730E\u624B\u30FB\u6297\u5996\u89C1\u4E60", en: "Leviathan Harpooner" },
    quote: {
      "zh-TW": "\u300C\u6211\u5011\u5728\u86C7\u86BA\u6E21\u9577\u5927\u7684\u5B69\u5B50\uFF0C\u9023\u5341\u4E08\u6D77\u86C7\u7684\u9006\u9C57\u90FD\u8A8D\u5F97\u6E05\u6E05\u695A\u695A\uFF01\u300D",
      "zh-CN": "\u300C\u6211\u4EEC\u5728\u86C7\u86BA\u6E21\u957F\u5927\u7684\u5B69\u5B50\uFF0C\u8FDE\u5341\u4E08\u6D77\u86C7\u7684\u9006\u9CDE\u90FD\u8BA4\u5F97\u6E05\u6E05\u695A\u695A\uFF01\u300D",
      en: '"Growing up in Sheran Cove teaches you exactly where a sea serpent\u2019s weak scales lie!"'
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +10%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +10%",
      en: "+10% Boss & Demon Damage"
    },
    bossDmgBonus: 0.1
  },
  {
    id: "lu_caoyao",
    rarity: "regular",
    icon: "\u{1F33F}",
    homePortId: "sheran",
    kingdom: "changfeng",
    cost: 150,
    name: { "zh-TW": "\u76E7\u8349\u85E5", "zh-CN": "\u5362\u8349\u836F", en: "Lu Caoyao" },
    title: { "zh-TW": "\u5357\u6D0B\u63A1\u85E5\u90CE\u4E2D", "zh-CN": "\u5357\u6D0B\u91C7\u836F\u90CE\u4E2D", en: "Southern Cove Herbalist" },
    role: { "zh-TW": "\u8239\u91AB\u640D\u7BA1\u30FB\u56DE\u5FA9\u898B\u7FD2", "zh-CN": "\u8239\u533B\u635F\u7BA1\u30FB\u56DE\u590D\u89C1\u4E60", en: "Shipboard Herbalist" },
    quote: {
      "zh-TW": "\u300C\u5357\u6D0B\u5947\u8349\u6B62\u8840\u5947\u5FEB\uFF0C\u914D\u6211\u9019\u58FA\u9752\u677E\u8102\uFF0C\u50B7\u8239\u50B7\u54E1\u4E00\u4F75\u6551\u56DE\uFF01\u300D",
      "zh-CN": "\u300C\u5357\u6D0B\u5947\u8349\u6B62\u8840\u5947\u5FEB\uFF0C\u914D\u6211\u8FD9\u58F6\u9752\u677E\u8102\uFF0C\u4F24\u8239\u4F24\u5458\u4E00\u5E76\u6551\u56DE\uFF01\u300D",
      en: '"Southern herbs knit wounds fast, and my pine-resin pitch seals splintered timber just as quick!"'
    },
    perkLabel: {
      "zh-TW": "\u6436\u4FEE\u56DE\u5FA9 +14%",
      "zh-CN": "\u62A2\u4FEE\u56DE\u590D +14%",
      en: "+14% Brace Heal"
    },
    braceHealBonus: 0.14
  },
  {
    id: "deng_haifeng",
    rarity: "regular",
    icon: "\u{1F41A}",
    homePortId: "sheran",
    kingdom: "changfeng",
    cost: 165,
    name: { "zh-TW": "\u9127\u6D77\u98A8", "zh-CN": "\u9093\u6D77\u98CE", en: "Deng Haifeng" },
    title: { "zh-TW": "\u86C7\u86BA\u7063\u63A1\u73E0\u5BA2", "zh-CN": "\u86C7\u86BA\u6E7E\u91C7\u73E0\u5BA2", en: "Sheran Bay Pearl-Diver" },
    role: { "zh-TW": "\u6C89\u5BF6\u6253\u6488\u30FB\u898B\u7FD2\u6F5B\u624B", "zh-CN": "\u6C89\u5B9D\u6253\u635E\u30FB\u89C1\u4E60\u6F5C\u624B", en: "Free-Diving Salvager" },
    quote: {
      "zh-TW": "\u300C\u4E00\u53E3\u6C23\u6F5B\u9032\u6DF1\u6D77\u5341\u4E08\uFF0C\u6C89\u8239\u5BF6\u7BB1\u88E1\u6700\u4EAE\u7684\u90A3\u9846\u591C\u660E\u73E0\u9003\u4E0D\u904E\u6211\u7684\u773C\uFF01\u300D",
      "zh-CN": "\u300C\u4E00\u53E3\u6C14\u6F5C\u8FDB\u6DF1\u6D77\u5341\u4E08\uFF0C\u6C89\u8239\u5B9D\u7BB1\u91CC\u6700\u4EAE\u7684\u90A3\u9897\u591C\u660E\u73E0\u9003\u4E0D\u8FC7\u6211\u7684\u773C\uFF01\u300D",
      en: '"Ten fathoms down on a single breath\u2014not a single sunken pearl escapes my eyes!"'
    },
    perkLabel: {
      "zh-TW": "\u6253\u6488\u8207\u52AB\u63A0\u9280\u5169 +10%\u30FB\u8CA8\u8259 +3",
      "zh-CN": "\u6253\u635E\u4E0E\u52AB\u63A0\u94F6\u4E24 +10%\u30FB\u8D27\u8231 +3",
      en: "+10% Plunder Silver \xB7 +3 Cargo Hold"
    },
    plunderBonus: 0.1,
    holdBonus: 3
  },
  {
    id: "lan_biyu",
    rarity: "rare",
    icon: "\u{1F30A}",
    homePortId: "sheran",
    kingdom: "changfeng",
    cost: 340,
    name: { "zh-TW": "\u85CD\u78A7\u7389", "zh-CN": "\u84DD\u78A7\u7389", en: "Lan Biyu" },
    title: { "zh-TW": "\u86C7\u86BA\u6E21\u78A7\u6D6A\u5973\u4FE0", "zh-CN": "\u86C7\u86BA\u6E21\u78A7\u6D6A\u5973\u4FA0", en: "Jade-Wave Heroine of Sheran" },
    role: { "zh-TW": "\u5357\u6D0B\u904A\u4FE0\u30FB\u75BE\u6230\u526F\u5B98", "zh-CN": "\u5357\u6D0B\u6E38\u4FA0\u30FB\u75BE\u6218\u526F\u5B98", en: "Southern Reef Privateer" },
    quote: {
      "zh-TW": "\u300C\u5357\u6D0B\u6D6A\u9AD8\u7901\u96AA\uFF0C\u6562\u8207\u6D77\u86DF\u722D\u92D2\u7684\u8239\u9577\uFF0C\u624D\u914D\u639B\u4E0A\u6211\u85CD\u78A7\u7389\u7684\u65D7\u865F\uFF01\u300D",
      "zh-CN": "\u300C\u5357\u6D0B\u6D6A\u9AD8\u7901\u9669\uFF0C\u6562\u4E0E\u6D77\u86DF\u4E89\u950B\u7684\u8239\u957F\uFF0C\u624D\u914D\u6302\u4E0A\u6211\u84DD\u78A7\u7389\u7684\u65D7\u53F7\uFF01\u300D",
      en: '"Among Sheran\u2019s reefs and serpents, only bold captains earn the right to sail under my pennant!"'
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +12%\u30FB\u706B\u7832\u50B7\u5BB3 +12%",
      "zh-CN": "\u822A\u901F +12%\u30FB\u706B\u70AE\u4F24\u5BB3 +12%",
      en: "+12% Sailing Speed \xB7 +12% Cannon Damage"
    },
    speedBonus: 0.12,
    cannonDmgBonus: 0.12
  },
  {
    id: "hai_wuyai",
    rarity: "legendary",
    icon: "\u{1F531}",
    homePortId: "sheran",
    kingdom: "changfeng",
    cost: 910,
    unlockReq: {
      kind: "sunk_min",
      count: 8,
      label: {
        "zh-TW": "\u7D2F\u8A08\u64CA\u6C89\u81F3\u5C11 8 \u8258\u6575\u8266",
        "zh-CN": "\u7D2F\u8BA1\u51FB\u6C89\u81F3\u5C11 8 \u8258\u654C\u8230",
        en: "Sink at least 8 Enemy Ships"
      }
    },
    name: { "zh-TW": "\u6D77\u7121\u6DAF", "zh-CN": "\u6D77\u65E0\u6DAF", en: "Hai Wuya" },
    title: { "zh-TW": "\u5357\u6D0B\u5C60\u86DF\u9738\u4E3B\u30FB\u7121\u6DAF\u6D77\u8056", "zh-CN": "\u5357\u6D0B\u5C60\u86DF\u9738\u4E3B\u30FB\u65E0\u6DAF\u6D77\u5723", en: "Boundless Sea-Saint & Serpent Slayer" },
    role: { "zh-TW": "\u767E\u6230\u63D0\u7763\u30FB\u50B3\u5947\u6230\u795E", "zh-CN": "\u767E\u6218\u63D0\u7763\u30FB\u4F20\u5947\u6218\u795E", en: "Legendary Sea-Battle Warlord" },
    quote: {
      "zh-TW": "\u300C\u516B\u8258\u6575\u8266\u6C89\u6C92\u5728\u4F60\u7832\u706B\u4E4B\u4E0B\u2014\u2014\u597D\uFF01\u96A8\u6211\u76F4\u6417\u6D77\u86DF\u6DF5\uFF0C\u63DA\u540D\u842C\u6D0B\uFF01\u300D",
      "zh-CN": "\u300C\u516B\u8258\u654C\u8230\u6C89\u6CA1\u5728\u4F60\u70AE\u706B\u4E4B\u4E0B\u2014\u2014\u597D\uFF01\u968F\u6211\u76F4\u6363\u6D77\u86DF\u6E0A\uFF0C\u626C\u540D\u4E07\u6D0B\uFF01\u300D",
      en: '"Eight enemy hulls sent to the abyss by your guns\u2014splendid! Now sail with me and claim the Myriad Sea!"'
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +26%\u30FB\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +26%\u30FB\u6E1B\u50B7 +18%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +26%\u30FB\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +26%\u30FB\u51CF\u4F24 +18%",
      en: "+26% Cannon Dmg \xB7 +26% Boss/Demon Dmg \xB7 +18% Dmg Reduction"
    },
    cannonDmgBonus: 0.26,
    bossDmgBonus: 0.26,
    dmgReduction: 0.18
  }
];
var OFFICER_DEFS = Object.fromEntries(
  OFFICER_LIST.map((o) => [o.id, o])
);
var SECT_DUEL_ARTS = {
  shushan_thunder: {
    "zh-TW": "\u300A\u8700\u5C71\u30FB\u4E5D\u9704\u528D\u96E8\u300B",
    "zh-CN": "\u300A\u8700\u5C71\u30FB\u4E5D\u9704\u5251\u96E8\u300B",
    en: "Mount Shu: Nine-Heavens Sword Rain"
  },
  kagemoon_slash: {
    "zh-TW": "\u300A\u5F71\u6708\u30FB\u5C45\u5408\u4E00\u9583\u300B",
    "zh-CN": "\u300A\u5F71\u6708\u30FB\u5C45\u5408\u4E00\u95EA\u300B",
    en: "Kagemoon: Iai Flash-Draw"
  },
  tiangong_volley: {
    "zh-TW": "\u300A\u5929\u5DE5\u30FB\u9739\u9742\u638C\u96F7\u300B",
    "zh-CN": "\u300A\u5929\u5DE5\u30FB\u9739\u96F3\u638C\u96F7\u300B",
    en: "Tiangong: Thunderbolt Palm"
  },
  wealth_aura: {
    "zh-TW": "\u300A\u9322\u80FD\u901A\u795E\u30FB\u91D1\u9418\u7834\u8CA1\u638C\u300B",
    "zh-CN": "\u300A\u94B1\u80FD\u901A\u795E\u30FB\u91D1\u949F\u7834\u8D22\u638C\u300B",
    en: "Coin-Transcendent: Golden Bell Palm"
  },
  qimen_wind: {
    "zh-TW": "\u300A\u5947\u9580\u30FB\u516B\u5366\u56F0\u9F8D\u9396\u300B",
    "zh-CN": "\u300A\u5947\u95E8\u30FB\u516B\u5366\u56F0\u9F99\u9501\u300B",
    en: "Qimen: Eight-Trigram Dragon Lock"
  },
  blacktide_fury: {
    "zh-TW": "\u300A\u9ED1\u6F6E\u30FB\u96D9\u5200\u8840\u715E\u65AC\u300B",
    "zh-CN": "\u300A\u9ED1\u6F6E\u30FB\u53CC\u5200\u8840\u715E\u65A9\u300B",
    en: "Blacktide: Twin-Blade Blood Cleave"
  },
  thunderbolt_blast: {
    "zh-TW": "\u300A\u9756\u5317\u30FB\u7384\u51B0\u88C2\u7532\u52C1\u300B",
    "zh-CN": "\u300A\u9756\u5317\u30FB\u7384\u51B0\u88C2\u7532\u52B2\u300B",
    en: "Jingbei: Boreal Armor-Rending Force"
  }
};
function getOfficerMartialProfile(officer) {
  const baseByRarity = {
    regular: 44,
    rare: 60,
    super: 76,
    legendary: 88
  };
  let power = baseByRarity[officer.rarity];
  const hasCombat = Boolean(officer.cannonDmgBonus || officer.bossDmgBonus || officer.dmgReduction);
  const hasTactical = Boolean(officer.plunderBonus || officer.skillCdBonus);
  const hasTrade = Boolean(officer.tradeSellBonus || officer.holdBonus);
  if (hasCombat) power += 10;
  if (hasTactical) power += 4;
  if (hasTrade && !hasCombat && !hasTactical) power -= 4;
  let hash = 0;
  for (let i = 0; i < officer.id.length; i++) {
    hash = (hash * 31 + officer.id.charCodeAt(i)) % 7;
  }
  const martialPower = Math.max(38, Math.min(98, power + hash));
  const titleRole = `${officer.title["zh-TW"]}${officer.role["zh-TW"]}`;
  const isQimenArchetype = titleRole.includes("\u5947\u9580") || titleRole.includes("\u6587\u8056") || titleRole.includes("\u661F\u8C61");
  let sectStyle;
  switch (officer.kingdom) {
    case "republic":
      sectStyle = isQimenArchetype || officer.skillCdBonus && !officer.tradeSellBonus ? "qimen_wind" : "wealth_aura";
      break;
    case "shuntian":
      sectStyle = isQimenArchetype || officer.skillCdBonus && !officer.cannonDmgBonus ? "qimen_wind" : "shushan_thunder";
      break;
    case "moonrise":
      sectStyle = "kagemoon_slash";
      break;
    case "changfeng":
      sectStyle = isQimenArchetype ? "qimen_wind" : "tiangong_volley";
      break;
    case "coalition":
      sectStyle = "thunderbolt_blast";
      break;
    case "outlaw":
      sectStyle = "blacktide_fury";
      break;
  }
  return {
    martialPower,
    sectStyle,
    duelArtName: SECT_DUEL_ARTS[sectStyle]
  };
}

// src/shared/worldData.ts
var WORLD_HALF_X = MAP_HALF_X;
var WORLD_HALF_Z = MAP_HALF_Z;
var STARTER_PORT_ID = "jinding";
var STARTER_TREASURY = 200;
var KINGDOM_NAMES = {
  republic: {
    "zh-TW": "\u5546\u696D\u5171\u548C",
    "zh-CN": "\u5546\u4E1A\u5171\u548C",
    en: "Merchant Republic"
  },
  shuntian: {
    "zh-TW": "\u9806\u5929\u738B\u671D",
    "zh-CN": "\u987A\u5929\u738B\u671D",
    en: "Shuntian Dynasty"
  },
  moonrise: {
    "zh-TW": "\u6708\u51FA\u5E1D\u570B",
    "zh-CN": "\u6708\u51FA\u5E1D\u56FD",
    en: "Moonrise Empire"
  },
  changfeng: {
    "zh-TW": "\u9577\u5CF0\u6C11\u570B",
    "zh-CN": "\u957F\u5CF0\u6C11\u56FD",
    en: "Changfeng Republic"
  },
  coalition: {
    "zh-TW": "\u9756\u5317\u56DB\u570B\u806F\u9632",
    "zh-CN": "\u9756\u5317\u56DB\u56FD\u8054\u9632",
    en: "Jingbei Coalition"
  },
  outlaw: {
    "zh-TW": "\u842C\u6D0B\u6D77\u76DC\u738B\u76DF",
    "zh-CN": "\u4E07\u6D0B\u6D77\u76D7\u738B\u76DF",
    en: "Pirate Kings League"
  }
};
function createDefaultKingdomRep() {
  return {
    republic: 0,
    shuntian: 0,
    moonrise: 0,
    changfeng: 0,
    coalition: 0,
    outlaw: 0
  };
}
function getKingdomRank(rep) {
  if (rep >= 150) {
    return {
      tier: 3,
      discountPct: 15,
      bonusPct: 15,
      freeRepair: true,
      titleI18n: {
        "zh-TW": "\u570B\u58EB\u63D0\u7763",
        "zh-CN": "\u56FD\u58EB\u63D0\u7763",
        en: "Grand Admiral"
      }
    };
  }
  if (rep >= 80) {
    return {
      tier: 2,
      discountPct: 10,
      bonusPct: 10,
      freeRepair: true,
      titleI18n: {
        "zh-TW": "\u6555\u5C01\u6D77\u5546",
        "zh-CN": "\u6555\u5C01\u6D77\u5546",
        en: "Chartered Captain"
      }
    };
  }
  if (rep >= 30) {
    return {
      tier: 1,
      discountPct: 5,
      bonusPct: 5,
      freeRepair: false,
      titleI18n: {
        "zh-TW": "\u53CB\u597D\u5546\u5BA2",
        "zh-CN": "\u53CB\u597D\u5546\u5BA2",
        en: "Friendly Merchant"
      }
    };
  }
  return {
    tier: 0,
    discountPct: 0,
    bonusPct: 0,
    freeRepair: false,
    titleI18n: {
      "zh-TW": "\u56DB\u6D77\u65C5\u5546",
      "zh-CN": "\u56DB\u6D77\u65C5\u5546",
      en: "Wandering Trader"
    }
  };
}
var PORT_DONATE_COST = 60;
var SECT_DONATE_COST = 80;
function getAffinityTier(val) {
  if (val <= -25) {
    return {
      id: "hostile",
      label: { "zh-TW": "\u6575\u5C0D", "zh-CN": "\u654C\u5BF9", en: "Hostile" },
      priceMod: -0.1
    };
  }
  if (val < 15) {
    return {
      id: "neutral",
      label: { "zh-TW": "\u4E2D\u7ACB", "zh-CN": "\u4E2D\u7ACB", en: "Neutral" },
      priceMod: 0
    };
  }
  if (val < 50) {
    return {
      id: "friendly",
      label: { "zh-TW": "\u53CB\u5584", "zh-CN": "\u53CB\u5584", en: "Friendly" },
      priceMod: 0.04
    };
  }
  return {
    id: "allied",
    label: { "zh-TW": "\u5FE0\u8AA0\u652F\u6301", "zh-CN": "\u5FE0\u8BDA\u652F\u6301", en: "Devoted Ally" },
    priceMod: 0.08
  };
}
function getSectAffinityTier(val) {
  if (val < 25) {
    return {
      id: "stranger",
      label: { "zh-TW": "\u521D\u8B58", "zh-CN": "\u521D\u8BC6", en: "Initiate" },
      cdReduction: 0,
      powerBonus: 0
    };
  }
  if (val < 55) {
    return {
      id: "acquaintance",
      label: { "zh-TW": "\u53CB\u5584", "zh-CN": "\u53CB\u5584", en: "Friendly" },
      cdReduction: 0.07,
      powerBonus: 0.08
    };
  }
  if (val < 85) {
    return {
      id: "trusted",
      label: { "zh-TW": "\u89AA\u4FE1", "zh-CN": "\u4EB2\u4FE1", en: "Trusted" },
      cdReduction: 0.14,
      powerBonus: 0.16
    };
  }
  return {
    id: "elder",
    label: { "zh-TW": "\u5B97\u9580\u5BA2\u537F", "zh-CN": "\u5B97\u95E8\u5BA2\u537F", en: "Sect Elder" },
    cdReduction: 0.2,
    powerBonus: 0.25
  };
}
var LETTER_OF_MARQUE_COST = 120;
var LETTERS_OF_MARQUE = {
  republic: {
    kingdom: "republic",
    icon: "\u{1FA99}",
    name: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u30FB\u91D1\u9F0E\u7279\u8A31\u72C0",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u30FB\u91D1\u9F0E\u7279\u8BB8\u72B6",
      en: "Merchant Republic \xB7 Jinding Letter of Marque"
    },
    perkLabel: {
      "zh-TW": "+10% \u8CE3\u8CA8\u6536\u76CA \xB7 +15% \u5546\u968A\u6536\u76CA \xB7 \u6D77\u76DC\u8CDE\u91D1 +25%",
      "zh-CN": "+10% \u5356\u8D27\u6536\u76CA \xB7 +15% \u5546\u961F\u6536\u76CA \xB7 \u6D77\u76D7\u8D4F\u91D1 +25%",
      en: "+10% Trade Sell \xB7 +15% Convoy Payout \xB7 +25% Pirate Bounty"
    },
    tradeSellBonus: 0.1,
    convoyPayoutBonus: 0.15
  },
  shuntian: {
    kingdom: "shuntian",
    icon: "\u{1F409}",
    name: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u30FB\u5B9A\u6D77\u6555\u5C01\u72C0",
      "zh-CN": "\u987A\u5929\u738B\u671D\u30FB\u5B9A\u6D77\u6555\u5C01\u72B6",
      en: "Shuntian Dynasty \xB7 Imperial Sea Charter"
    },
    perkLabel: {
      "zh-TW": "+12% \u706B\u7832\u50B7\u5BB3 \xB7 +10% \u8239\u9AD4\u4E0A\u9650 \xB7 \u6D77\u76DC\u8CDE\u91D1 +25%",
      "zh-CN": "+12% \u706B\u70AE\u4F24\u5BB3 \xB7 +10% \u8239\u4F53\u4E0A\u9650 \xB7 \u6D77\u76D7\u8D4F\u91D1 +25%",
      en: "+12% Cannon DMG \xB7 +10% Max Hull HP \xB7 +25% Pirate Bounty"
    },
    cannonDmgBonus: 0.12,
    maxHpBonus: 0.1
  },
  moonrise: {
    kingdom: "moonrise",
    icon: "\u{1F338}",
    name: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u30FB\u5FA1\u6D77\u5DE1\u72E9\u72C0",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u30FB\u5FA1\u6D77\u5DE1\u72E9\u72B6",
      en: "Moonrise Empire \xB7 Imperial Patrol Writ"
    },
    perkLabel: {
      "zh-TW": "+10% \u822A\u901F \xB7 -15% \u9580\u6D3E\u51B7\u537B \xB7 \u6D77\u76DC\u8CDE\u91D1 +25%",
      "zh-CN": "+10% \u822A\u901F \xB7 -15% \u95E8\u6D3E\u51B7\u5374 \xB7 \u6D77\u76D7\u8D4F\u91D1 +25%",
      en: "+10% Sailing Speed \xB7 -15% Sect Skill CD \xB7 +25% Pirate Bounty"
    },
    speedBonus: 0.1,
    skillCdReduction: 0.15
  },
  changfeng: {
    kingdom: "changfeng",
    icon: "\u26A1",
    name: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u30FB\u8ECD\u5DE5\u79C1\u63A0\u72C0",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u30FB\u519B\u5DE5\u79C1\u63A0\u72B6",
      en: "Changfeng Republic \xB7 Arsenal Privateer Writ"
    },
    perkLabel: {
      "zh-TW": "+15% \u9060\u7832\u8207\u9996\u9818\u50B7\u5BB3 \xB7 +10% \u6253\u6488\u52AB\u63A0 \xB7 \u6D77\u76DC\u8CDE\u91D1 +25%",
      "zh-CN": "+15% \u8FDC\u70AE\u4E0E\u9996\u9886\u4F24\u5BB3 \xB7 +10% \u6253\u635E\u52AB\u63A0 \xB7 \u6D77\u76D7\u8D4F\u91D1 +25%",
      en: "+15% Long-Shot & Boss DMG \xB7 +10% Plunder \xB7 +25% Pirate Bounty"
    },
    longShotBossBonus: 0.15,
    plunderBonus: 0.1
  }
};
var SHIP_CLASSES = {
  skiff: {
    id: "skiff",
    name: {
      "zh-TW": "\u8F15\u578B\u5C0F\u5E06\u8239",
      "zh-CN": "\u8F7B\u578B\u5C0F\u5E06\u8239",
      en: "Light Skiff"
    },
    blurb: {
      "zh-TW": "\u91D1\u9F0E\u5CF6\u5E38\u898B\u7684\u65B0\u624B\u6D77\u5546\u5FEB\u8247\uFF0C\u5403\u6C34\u6DFA\u3001\u8FF4\u65CB\u6975\u9748\uFF0C\u9069\u5408\u8FD1\u6D0B\u8A66\u6C34\u8207\u7A7F\u884C\u6697\u7901\u3002",
      "zh-CN": "\u91D1\u9F0E\u5C9B\u5E38\u89C1\u7684\u65B0\u624B\u6D77\u5546\u5FEB\u8247\uFF0C\u5403\u6C34\u6D45\u3001\u56DE\u65CB\u6781\u7075\uFF0C\u9002\u5408\u8FD1\u6D0B\u8BD5\u6C34\u4E0E\u7A7F\u884C\u6697\u7901\u3002",
      en: "A nimble shallow-draft trader skiff common around Jinding Island, built for tight reef turns and fledgling captains."
    },
    maxHp: 120,
    cargoCap: 12,
    crewCap: 1,
    baseSpeed: 78,
    cannonsPerSide: 2,
    dmgReduction: 0,
    cost: 0,
    turnBonus: 0.2,
    masts: 1,
    cabinSlots: 1
  },
  sloop: {
    id: "sloop",
    name: {
      "zh-TW": "\u55AE\u6845\u4E09\u89D2\u5E06\u8239",
      "zh-CN": "\u5355\u6845\u4E09\u89D2\u5E06\u8239",
      en: "Lateen Sloop"
    },
    blurb: {
      "zh-TW": "\u914D\u5099\u659C\u6841\u5927\u4E09\u89D2\u5E06\u7684\u9AD8\u901F\u5DE1\u6D0B\u8239\uFF0C\u6436\u98A8\u80FD\u529B\u51A0\u7D55\u842C\u6D0B\uFF0C\u6DF1\u5F97\u8D70\u79C1\u5BA2\u8207\u65A5\u5019\u9752\u775E\u3002",
      "zh-CN": "\u914D\u5907\u659C\u6841\u5927\u4E09\u89D2\u5E06\u7684\u9AD8\u901F\u5DE1\u6D0B\u8239\uFF0C\u62A2\u98CE\u80FD\u529B\u51A0\u7EDD\u4E07\u6D0B\uFF0C\u6DF1\u5F97\u8D70\u79C1\u5BA2\u4E0E\u65A5\u5019\u9752\u7750\u3002",
      en: "Rigged with a sweeping lateen sail that slices across crosswinds, favored by swift couriers, scouts, and corsairs."
    },
    maxHp: 165,
    cargoCap: 18,
    crewCap: 2,
    baseSpeed: 96,
    cannonsPerSide: 3,
    dmgReduction: 0.04,
    cost: 300,
    turnBonus: 0.14,
    masts: 1,
    cabinSlots: 2
  },
  caravel: {
    id: "caravel",
    name: {
      "zh-TW": "\u6708\u51FA\u8F15\u5FEB\u63A2\u96AA\u8239",
      "zh-CN": "\u6708\u51FA\u8F7B\u5FEB\u63A2\u9669\u8239",
      en: "Moonrise Caravel"
    },
    blurb: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u6708\u4EAC\u8239\u5EE0\u7CBE\u9020\u7684\u96D9\u6845\u9060\u6D0B\u63A2\u96AA\u8239\uFF0C\u8239\u8EAB\u4FEE\u9577\u7834\u6D6A\u8FC5\u6377\uFF0C\u6975\u64C5\u9577\u9014\u5947\u89C0\u6E2C\u7E6A\u8207\u8DE8\u6D0B\u5FEB\u904B\u3002",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u6708\u4EAC\u8239\u5382\u7CBE\u9020\u7684\u53CC\u6845\u8FDC\u6D0B\u63A2\u9669\u8239\uFF0C\u8239\u8EAB\u4FEE\u957F\u7834\u6D6A\u8FC5\u6377\uFF0C\u6781\u64C5\u957F\u9014\u5947\u89C2\u6D4B\u7ED8\u4E0E\u8DE8\u6D0B\u5FEB\u8FD0\u3002",
      en: "A sleek two-masted exploration caravel built in Tsukikyo\u2014blazing fast under open-sea winds and built for charting distant wonders."
    },
    maxHp: 190,
    cargoCap: 24,
    crewCap: 2,
    baseSpeed: 104,
    cannonsPerSide: 3,
    dmgReduction: 0.06,
    cost: 520,
    turnBonus: 0.18,
    masts: 2,
    cabinSlots: 2
  },
  junk: {
    id: "junk",
    name: {
      "zh-TW": "\u798F\u8239",
      "zh-CN": "\u798F\u8239",
      en: "Shuntian War Junk"
    },
    blurb: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u6C34\u5E2B\u8207\u5927\u5546\u5E6B\u4E3B\u529B\u786C\u5E06\u5927\u8239\uFF0C\u9AD8\u6602\u8239\u824F\u7834\u6D6A\u7A69\u5065\uFF0C\u6C34\u5BC6\u9694\u8259\u5805\u5BE6\u8010\u6230\u3002",
      "zh-CN": "\u987A\u5929\u738B\u671D\u6C34\u5E08\u4E0E\u5927\u5546\u5E2E\u4E3B\u529B\u786C\u5E06\u5927\u8239\uFF0C\u9AD8\u6602\u8239\u824F\u7834\u6D6A\u7A33\u5065\uFF0C\u6C34\u5BC6\u9694\u8231\u575A\u5B9E\u8010\u6218\u3002",
      en: "High-prowed battened-sail vessel of the Shuntian fleets, balancing watertight bulkheads, broadside firepower, and deep holds."
    },
    maxHp: 240,
    cargoCap: 30,
    crewCap: 3,
    baseSpeed: 88,
    cannonsPerSide: 4,
    dmgReduction: 0.08,
    cost: 800,
    turnBonus: 0,
    masts: 3,
    cabinSlots: 2
  },
  brigantine: {
    id: "brigantine",
    name: {
      "zh-TW": "\u9ED1\u6F6E\u96D9\u6845\u7375\u8266",
      "zh-CN": "\u9ED1\u6F6E\u53CC\u6845\u730E\u8230",
      en: "Blacktide Brigantine"
    },
    blurb: {
      "zh-TW": "\u9ED1\u6F6E\u4E4B\u6E2F\u6D77\u76DC\u738B\u76DF\u937E\u611B\u7684\u9AD8\u901F\u63A0\u596A\u96D9\u6845\u6230\u8266\uFF0C\u517C\u5177\u8FC5\u731B\u8FFD\u64CA\u822A\u901F\u3001\u56DB\u5E2D\u6C34\u624B\u7DE8\u5236\u8207\u4E94\u9580\u91CD\u8237\u7832\u3002",
      "zh-CN": "\u9ED1\u6F6E\u4E4B\u6E2F\u6D77\u76D7\u738B\u76DF\u949F\u7231\u7684\u9AD8\u901F\u63A0\u593A\u53CC\u6845\u6218\u8230\uFF0C\u517C\u5177\u8FC5\u731B\u8FFD\u51FB\u822A\u901F\u3001\u56DB\u5E2D\u6C34\u624B\u7F16\u5236\u4E0E\u4E94\u95E8\u91CD\u8237\u70AE\u3002",
      en: "Favored raider of the Blacktide Pirate Kings\u2014combining pursuit-grade speed, a four-berth fighting crew, and five-gun broadsides."
    },
    maxHp: 270,
    cargoCap: 20,
    crewCap: 4,
    baseSpeed: 102,
    cannonsPerSide: 5,
    dmgReduction: 0.1,
    cost: 1150,
    turnBonus: 0.1,
    masts: 2,
    cabinSlots: 3
  },
  merchant_galleon: {
    id: "merchant_galleon",
    name: {
      "zh-TW": "\u91D1\u9F0E\u842C\u5546\u5DE8\u8F2A",
      "zh-CN": "\u91D1\u9F0E\u4E07\u5546\u5DE8\u8F6E",
      en: "Jinding Grand Galleon"
    },
    blurb: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u91D1\u9F0E\u7E3D\u5546\u6703\u5C08\u9020\u7684\u4E09\u6845\u8D85\u5927\u5BB9\u91CF\u5546\u904B\u5DE8\u8F2A\uFF0C\u6EFF\u8F09\u4E94\u5341\u516D\u8259\u73CD\u8CA8\u6A6B\u884C\u56DB\u570B\u5546\u8DEF\u3002",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u91D1\u9F0E\u603B\u5546\u4F1A\u4E13\u9020\u7684\u4E09\u6845\u8D85\u5927\u5BB9\u91CF\u5546\u8FD0\u5DE8\u8F6E\uFF0C\u6EE1\u8F7D\u4E94\u5341\u516D\u8231\u73CD\u8D27\u6A2A\u884C\u56DB\u56FD\u5546\u8DEF\u3002",
      en: "A towering three-masted Republic merchantman engineered for massive 56-unit cargo hauls across the Four Kingdoms."
    },
    maxHp: 310,
    cargoCap: 56,
    crewCap: 3,
    baseSpeed: 82,
    cannonsPerSide: 3,
    dmgReduction: 0.12,
    cost: 1400,
    turnBonus: -0.06,
    masts: 3,
    cabinSlots: 3
  },
  ironclad: {
    id: "ironclad",
    name: {
      "zh-TW": "\u9435\u6BBC\u8239",
      "zh-CN": "\u94C1\u58F3\u8239",
      en: "Armored Ironclad"
    },
    blurb: {
      "zh-TW": "\u5929\u5DE5\u95A3\u8207\u9756\u5317\u8ECD\u5DE5\u5408\u9444\u91DC\u5C71\u7384\u9435\u88DD\u7532\u8266\uFF0C\u8239\u8237\u8986\u9435\u5982\u79FB\u52D5\u5821\u58D8\uFF0C\u5C08\u524B\u72C2\u66B4\u70AE\u706B\u8207\u5317\u6E9F\u5996\u8266\u3002",
      "zh-CN": "\u5929\u5DE5\u9601\u4E0E\u9756\u5317\u519B\u5DE5\u5408\u94F8\u91DC\u5C71\u7384\u94C1\u88C5\u7532\u8230\uFF0C\u8239\u8237\u8986\u94C1\u5982\u79FB\u52A8\u5821\u5792\uFF0C\u4E13\u514B\u72C2\u66B4\u70AE\u706B\u4E0E\u5317\u6E9F\u5996\u8230\u3002",
      en: "Clad in hammered Fushan black-iron plates by Tiangong artificers\u2014a floating bastion forged to trade broadsides with demon warships."
    },
    maxHp: 400,
    cargoCap: 22,
    crewCap: 3,
    baseSpeed: 84,
    cannonsPerSide: 5,
    dmgReduction: 0.2,
    cost: 1600,
    turnBonus: -0.08,
    masts: 2,
    cabinSlots: 3
  },
  crimson_frigate: {
    id: "crimson_frigate",
    name: {
      "zh-TW": "\u6625\u96E8\u8D64\u7130\u7832\u8266",
      "zh-CN": "\u6625\u96E8\u8D64\u7130\u70AE\u8230",
      en: "Spring-Rain Fire Frigate"
    },
    blurb: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u6625\u96E8\u5DE5\u574A\u8207\u9739\u9742\u5802\u806F\u624B\u6253\u9020\u7684\u6731\u6F06\u4E09\u6845\u4E3B\u529B\u7832\u8266\uFF0C\u516D\u9580\u706B\u7832\u9F4A\u9CF4\u5982\u8D64\u7130\u50BE\u6D77\u3002",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u6625\u96E8\u5DE5\u574A\u4E0E\u9739\u96F3\u5802\u8054\u624B\u6253\u9020\u7684\u6731\u6F06\u4E09\u6845\u4E3B\u529B\u70AE\u8230\uFF0C\u516D\u95E8\u706B\u70AE\u9F50\u9E23\u5982\u8D64\u7130\u503E\u6D77\u3002",
      en: "A crimson-lacquered three-masted warship forged by Chunyu artificers and Thunderbolt Hall, unleashing scorching six-gun salvos."
    },
    maxHp: 360,
    cargoCap: 26,
    crewCap: 4,
    baseSpeed: 96,
    cannonsPerSide: 6,
    dmgReduction: 0.16,
    cost: 2200,
    turnBonus: 0.02,
    masts: 3,
    cabinSlots: 3
  },
  treasure: {
    id: "treasure",
    name: {
      "zh-TW": "\u4E5D\u6845\u5BF6\u8239",
      "zh-CN": "\u4E5D\u6845\u5B9D\u8239",
      en: "Nine-Mast Treasure Ship"
    },
    blurb: {
      "zh-TW": "\u6A6B\u8DE8\u56DB\u570B\u842C\u6D0B\u7684\u50B3\u5947\u5DE8\u8266\uFF0C\u96F2\u5E06\u853D\u65E5\u3001\u8CA8\u8259\u5982\u57CE\uFF0C\u5169\u8237\u91CD\u7832\u9F4A\u9CF4\u8DB3\u4EE5\u9707\u61FE\u6574\u7247\u6D77\u57DF\u3002",
      "zh-CN": "\u6A2A\u8DE8\u56DB\u56FD\u4E07\u6D0B\u7684\u4F20\u5947\u5DE8\u8230\uFF0C\u4E91\u5E06\u853D\u65E5\u3001\u8D27\u8231\u5982\u57CE\uFF0C\u4E24\u8237\u91CD\u70AE\u9F50\u9E23\u8DB3\u4EE5\u9707\u6151\u6574\u7247\u6D77\u57DF\u3002",
      en: "Sovereign leviathan of the Myriad Sea: towering cloud-sails, cavernous silk vaults, and thunderous six-gun broadsides."
    },
    maxHp: 350,
    cargoCap: 45,
    crewCap: 4,
    baseSpeed: 108,
    cannonsPerSide: 6,
    dmgReduction: 0.14,
    cost: 3e3,
    turnBonus: -0.05,
    masts: 4,
    cabinSlots: 4
  },
  dragon_dreadnought: {
    id: "dragon_dreadnought",
    name: {
      "zh-TW": "\u9806\u5929\u56DB\u6D77\u9F8D\u738B\u65D7\u8266",
      "zh-CN": "\u987A\u5929\u56DB\u6D77\u9F99\u738B\u65D7\u8230",
      en: "Imperial Dragon Dreadnought"
    },
    blurb: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u9752\u5DDE\u7687\u5BB6\u8239\u5EE0\u50BE\u8209\u570B\u4E4B\u529B\u7763\u9020\u7684\u7D42\u6975\u56DB\u6845\u9F8D\u9996\u7121\u754F\u8266\uFF0C\u7384\u9435\u91CD\u7532\u3001\u4E03\u9580\u93AE\u6D77\u91CD\u7832\u8207\u56DB\u5EA7\u6539\u88DD\u8239\u8259\u5A01\u58D3\u842C\u6D0B\u3002",
      "zh-CN": "\u987A\u5929\u738B\u671D\u9752\u5DDE\u7687\u5BB6\u8239\u5382\u503E\u4E3E\u56FD\u4E4B\u529B\u7763\u9020\u7684\u7EC8\u6781\u56DB\u6845\u9F99\u9996\u65E0\u754F\u8230\uFF0C\u7384\u94C1\u91CD\u7532\u3001\u4E03\u95E8\u9547\u6D77\u91CD\u70AE\u4E0E\u56DB\u5EA7\u6539\u88C5\u8239\u8231\u5A01\u538B\u4E07\u6D0B\u3002",
      en: "Supreme four-masted flagship of the Shuntian Imperial Navy\u2014black-iron plating, seven-gun broadsides, five crew berths, and four customizable cabins."
    },
    maxHp: 520,
    cargoCap: 38,
    crewCap: 5,
    baseSpeed: 98,
    cannonsPerSide: 7,
    dmgReduction: 0.26,
    cost: 4500,
    turnBonus: -0.04,
    masts: 4,
    cabinSlots: 4
  }
};
var CABIN_DEFS = {
  cargo_hold: {
    id: "cargo_hold",
    icon: "\u{1F4E6}",
    cost: 120,
    name: {
      "zh-TW": "\u64F4\u5145\u8CA8\u8259",
      "zh-CN": "\u6269\u5145\u8D27\u8231",
      en: "Expanded Cargo Hold"
    },
    desc: {
      "zh-TW": "\u52A0\u8A2D\u96D9\u5C64\u9632\u6F6E\u9694\u8259\u8207\u540A\u8CA8\u7D5E\u76E4\uFF0C\u5927\u5E45\u64F4\u5145\u9060\u6D0B\u5546\u904B\u8F09\u8CA8\u91CF\u3002",
      "zh-CN": "\u52A0\u8BBE\u53CC\u5C42\u9632\u6F6E\u9694\u8231\u4E0E\u540A\u8D27\u7EDE\u76D8\uFF0C\u5927\u5E45\u6269\u5145\u8FDC\u6D0B\u5546\u8FD0\u8F7D\u8D27\u91CF\u3002",
      en: "Reinforced double-decked dry holds and cargo winches that expand trade capacity."
    },
    perkLabel: {
      "zh-TW": "\u8CA8\u8259\u4E0A\u9650 +10",
      "zh-CN": "\u8D27\u8231\u4E0A\u9650 +10",
      en: "+10 Cargo Capacity"
    },
    cargoBonus: 10
  },
  gun_deck: {
    id: "gun_deck",
    icon: "\u{1F4A5}",
    cost: 120,
    name: {
      "zh-TW": "\u91CD\u7832\u7532\u677F",
      "zh-CN": "\u91CD\u70AE\u7532\u677F",
      en: "Reinforced Gun Deck"
    },
    desc: {
      "zh-TW": "\u6539\u88DD\u5929\u5DE5\u6ED1\u8ECC\u7832\u5EA7\u8207\u9632\u6F6E\u706B\u85E5\u5EAB\uFF0C\u63D0\u5347\u8237\u5074\u9F4A\u5C04\u5A01\u529B\u8207\u88DD\u586B\u6548\u7387\u3002",
      "zh-CN": "\u6539\u88C5\u5929\u5DE5\u6ED1\u8F68\u70AE\u5EA7\u4E0E\u9632\u6F6E\u706B\u836F\u5E93\uFF0C\u63D0\u5347\u8237\u4FA7\u9F50\u5C04\u5A01\u529B\u4E0E\u88C5\u586B\u6548\u7387\u3002",
      en: "Precision recoil rails and dry powder magazines boosting cannon damage and reload speed."
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +12%\u30FB\u88DD\u586B\u901F\u5EA6 +8%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +12%\u30FB\u88C5\u586B\u901F\u5EA6 +8%",
      en: "+12% Cannon DMG \xB7 +8% Reload Speed"
    },
    cannonDmgBonus: 0.12,
    reloadBonus: 0.08
  },
  crew_quarters: {
    id: "crew_quarters",
    icon: "\u{1F6CF}\uFE0F",
    cost: 120,
    name: {
      "zh-TW": "\u6C34\u624B\u8D77\u5C45\u8259",
      "zh-CN": "\u6C34\u624B\u8D77\u5C45\u8231",
      en: "Expanded Crew Quarters"
    },
    desc: {
      "zh-TW": "\u589E\u5EFA\u540A\u5E8A\u8259\u623F\u8207\u63A5\u8237\u6230\u5099\u67B6\uFF0C\u64F4\u7DE8\u6C34\u624B\u5E2D\u6B21\u4E26\u63D0\u5347\u6230\u5834\u641C\u522E\u6536\u76CA\u3002",
      "zh-CN": "\u589E\u5EFA\u540A\u5E8A\u8231\u623F\u4E0E\u63A5\u8237\u6218\u5907\u67B6\uFF0C\u6269\u7F16\u6C34\u624B\u5E2D\u6B21\u5E76\u63D0\u5347\u6218\u573A\u641C\u522E\u6536\u76CA\u3002",
      en: "Additional hammocks and boarding lockers adding a crew berth and richer battle plunder."
    },
    perkLabel: {
      "zh-TW": "\u6C34\u624B\u4E0A\u9650 +1\u30FB\u52AB\u63A0\u6253\u6488 +15%",
      "zh-CN": "\u6C34\u624B\u4E0A\u9650 +1\u30FB\u52AB\u63A0\u6253\u635E +15%",
      en: "+1 Crew Cap \xB7 +15% Plunder & Salvage"
    },
    crewCapBonus: 1,
    plunderBonus: 0.15
  },
  armor_bulkhead: {
    id: "armor_bulkhead",
    icon: "\u{1F6E1}\uFE0F",
    cost: 120,
    name: {
      "zh-TW": "\u7384\u9435\u88DD\u7532\u9694\u8259",
      "zh-CN": "\u7384\u94C1\u88C5\u7532\u9694\u8231",
      en: "Armored Bulkhead"
    },
    desc: {
      "zh-TW": "\u4EE5\u91DC\u5C71\u7384\u9435\u808B\u9AA8\u52A0\u56FA\u6C34\u5BC6\u9694\u8259\uFF0C\u986F\u8457\u63D0\u9AD8\u8239\u9AD4\u8010\u4E45\u4E26\u5438\u6536\u7832\u706B\u885D\u64CA\u3002",
      "zh-CN": "\u4EE5\u91DC\u5C71\u7384\u94C1\u808B\u9AA8\u52A0\u56FA\u6C34\u5BC6\u9694\u8231\uFF0C\u663E\u8457\u63D0\u9AD8\u8239\u4F53\u8010\u4E45\u5E76\u5438\u6536\u70AE\u706B\u51B2\u51FB\u3002",
      en: "Black-iron watertight ribs reinforcing hull integrity and blunting incoming broadsides."
    },
    perkLabel: {
      "zh-TW": "\u8010\u4E45\u4E0A\u9650 +35\u30FB\u6E1B\u50B7 +6%",
      "zh-CN": "\u8010\u4E45\u4E0A\u9650 +35\u30FB\u51CF\u4F24 +6%",
      en: "+35 Max Hull HP \xB7 +6% DMG Reduction"
    },
    maxHpBonus: 35,
    dmgReduction: 0.06
  },
  infirmary: {
    id: "infirmary",
    icon: "\u{1F3E5}",
    cost: 120,
    name: {
      "zh-TW": "\u91AB\u52D9\u640D\u7BA1\u8259",
      "zh-CN": "\u533B\u52A1\u635F\u7BA1\u8231",
      en: "Ship Infirmary & Damage Control"
    },
    desc: {
      "zh-TW": "\u914D\u5099\u9748\u85E5\u6750\u5EAB\u8207\u640D\u7BA1\u6728\u5DE5\u574A\uFF0C\u822A\u884C\u6642\u6301\u7E8C\u4FEE\u88DC\u8239\u9AD4\u4E26\u5F37\u5316\u7DCA\u6025\u6436\u4FEE\u6548\u679C\u3002",
      "zh-CN": "\u914D\u5907\u7075\u836F\u6750\u5E93\u4E0E\u635F\u7BA1\u6728\u5DE5\u574A\uFF0C\u822A\u884C\u65F6\u6301\u7EED\u4FEE\u8865\u8239\u4F53\u5E76\u5F3A\u5316\u7D27\u6025\u62A2\u4FEE\u6548\u679C\u3002",
      en: "Apothecary stores and shipwright benches providing steady hull regen and stronger Brace repairs."
    },
    perkLabel: {
      "zh-TW": "\u81EA\u7652 +2.5 HP/\u79D2\u30FB\u6436\u4FEE\u56DE\u5FA9 +18%",
      "zh-CN": "\u81EA\u6108 +2.5 HP/\u79D2\u30FB\u62A2\u4FEE\u56DE\u590D +18%",
      en: "+2.5 HP/s Regen \xB7 +18% Brace Heal"
    },
    regenPerSec: 2.5,
    braceHealBonus: 0.18
  },
  crows_nest: {
    id: "crows_nest",
    icon: "\u{1F52D}",
    cost: 120,
    name: {
      "zh-TW": "\u77AD\u671B\u89C0\u98A8\u53F0",
      "zh-CN": "\u77AD\u671B\u89C2\u98CE\u53F0",
      en: "Crow's Nest Observatory"
    },
    desc: {
      "zh-TW": "\u9AD8\u8073\u6845\u9802\u89C0\u98A8\u6E2C\u6D41\u53F0\uFF0C\u52A9\u8235\u624B\u6436\u4F54\u9806\u98A8\u4E26\u5927\u5E45\u7E2E\u77ED\u9580\u6D3E\u7D55\u5B78\u51B7\u537B\u3002",
      "zh-CN": "\u9AD8\u8038\u6845\u9876\u89C2\u98CE\u6D4B\u6D41\u53F0\uFF0C\u52A9\u8235\u624B\u62A2\u5360\u987A\u98CE\u5E76\u5927\u5E45\u7F29\u77ED\u95E8\u6D3E\u7EDD\u5B66\u51B7\u5374\u3002",
      en: "High-mast wind lookout that boosts sailing speed and hastens sect skill cooldowns."
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +8%\u30FB\u7D55\u5B78\u51B7\u537B -10%",
      "zh-CN": "\u822A\u901F +8%\u30FB\u7EDD\u5B66\u51B7\u5374 -10%",
      en: "+8% Speed \xB7 -10% Skill Cooldown"
    },
    speedBonus: 0.08,
    skillCdBonus: 0.1
  }
};
var CABIN_LIST = [
  CABIN_DEFS.cargo_hold,
  CABIN_DEFS.gun_deck,
  CABIN_DEFS.crew_quarters,
  CABIN_DEFS.armor_bulkhead,
  CABIN_DEFS.infirmary,
  CABIN_DEFS.crows_nest
];
var CREW_DEFS = {
  sailor: {
    id: "sailor",
    name: {
      "zh-TW": "\u96DC\u5DE5\u6C34\u624B",
      "zh-CN": "\u6742\u5DE5\u6C34\u624B",
      en: "Able Deckhand"
    },
    desc: {
      "zh-TW": "\u9577\u5E74\u5F80\u8FD4\u56DB\u570B\u822A\u7DDA\u7684\u719F\u7DF4\u64CD\u5E06\u624B\uFF0C\u61C2\u5F97\u9806\u61C9\u6D0B\u6D41\u8207\u6436\u98A8\u63DB\u8237\u3002",
      "zh-CN": "\u957F\u5E74\u5F80\u8FD4\u56DB\u56FD\u822A\u7EBF\u7684\u719F\u7EC3\u64CD\u5E06\u624B\uFF0C\u61C2\u5F97\u987A\u5E94\u6D0B\u6D41\u4E0E\u62A2\u98CE\u6362\u8237\u3002",
      en: "Seasoned rigging hands versed in the currents and monsoon shifts of the Four Kingdoms."
    },
    bonusLabel: {
      "zh-TW": "+8% \u822A\u901F",
      "zh-CN": "+8% \u822A\u901F",
      en: "+8% Sailing Speed"
    },
    cost: 120
  },
  guard: {
    id: "guard",
    name: {
      "zh-TW": "\u8001\u7DF4\u8B77\u885B",
      "zh-CN": "\u8001\u7EC3\u62A4\u536B",
      en: "Veteran Marine Guard"
    },
    desc: {
      "zh-TW": "\u66FE\u96A8\u5546\u968A\u95D6\u904E\u65B7\u9B42\u6C34\u9053\u7684\u8B77\u8239\u6B66\u5E2B\uFF0C\u64C5\u9577\u640D\u7BA1\u5835\u6F0F\u8207\u8B77\u8237\u9632\u79A6\u3002",
      "zh-CN": "\u66FE\u968F\u5546\u961F\u95EF\u8FC7\u65AD\u9B42\u6C34\u9053\u7684\u62A4\u8239\u6B66\u5E08\uFF0C\u64C5\u957F\u635F\u7BA1\u5835\u6F0F\u4E0E\u62A4\u8237\u9632\u5FA1\u3002",
      en: "Battle-tested convoy escorts skilled at shoring up splintered planks and bracing through broadsides."
    },
    bonusLabel: {
      "zh-TW": "-12% \u53D7\u64CA\u50B7\u5BB3",
      "zh-CN": "-12% \u53D7\u51FB\u4F24\u5BB3",
      en: "-12% Hull Damage Taken"
    },
    cost: 260
  },
  veteran: {
    id: "veteran",
    name: {
      "zh-TW": "\u9000\u5F79\u6B66\u4EBA",
      "zh-CN": "\u9000\u5F79\u6B66\u4EBA",
      en: "Retired Martial Adept"
    },
    desc: {
      "zh-TW": "\u9000\u96B1\u6C5F\u6E56\u7684\u5167\u5BB6\u9AD8\u624B\u8207\u795E\u7832\u624B\uFF0C\u80FD\u5C07\u771F\u6C23\u704C\u6CE8\u706B\u7832\u8207\u9580\u6D3E\u6BBA\u62DB\u4E4B\u4E2D\u3002",
      "zh-CN": "\u9000\u9690\u6C5F\u6E56\u7684\u5185\u5BB6\u9AD8\u624B\u4E0E\u795E\u70AE\u624B\uFF0C\u80FD\u5C06\u771F\u6C14\u704C\u6CE8\u706B\u70AE\u4E0E\u95E8\u6D3E\u6740\u62DB\u4E4B\u4E2D\u3002",
      en: "Former sect gunners and martial masters who channel inner qi into cannon salvos and sect techniques."
    },
    bonusLabel: {
      "zh-TW": "+18% \u706B\u7832\u8207\u6B66\u5B78\u50B7\u5BB3",
      "zh-CN": "+18% \u706B\u70AE\u4E0E\u6B66\u5B66\u4F24\u5BB3",
      en: "+18% Broadside & Martial Damage"
    },
    cost: 520
  },
  pcrew: {
    id: "pcrew",
    name: {
      "zh-TW": "\u9ED1\u6F6E\u6D77\u76DC\u773E",
      "zh-CN": "\u9ED1\u6F6E\u6D77\u76D7\u4F17",
      en: "Blacktide Raider Crew"
    },
    desc: {
      "zh-TW": "\u50C5\u5728\u9ED1\u6F6E\u4E4B\u6E2F\u62DB\u52DF\u7684\u4EA1\u547D\u6C34\u624B\uFF0C\u719F\u6089\u641C\u522E\u6C89\u8239\u6697\u683C\u8207\u6230\u5834\u52AB\u63A0\u4E4B\u9053\u3002",
      "zh-CN": "\u4EC5\u5728\u9ED1\u6F6E\u4E4B\u6E2F\u62DB\u52DF\u7684\u4EA1\u547D\u6C34\u624B\uFF0C\u719F\u6089\u641C\u522E\u6C89\u8239\u6697\u683C\u4E0E\u6218\u573A\u52AB\u63A0\u4E4B\u9053\u3002",
      en: "Cutthroat corsairs hired exclusively at Blacktide Haven\u2014experts at prying hidden bullion from sinking hulls."
    },
    bonusLabel: {
      "zh-TW": "+25% \u52AB\u63A0\u9280\u5169\u8207\u6230\u5229\u54C1",
      "zh-CN": "+25% \u52AB\u63A0\u94F6\u4E24\u4E0E\u6218\u5229\u54C1",
      en: "+25% Plunder Silver & Spoils"
    },
    cost: 450,
    onlyPortId: "blacktide"
  }
};
var CREW_LIST = [
  CREW_DEFS.sailor,
  CREW_DEFS.guard,
  CREW_DEFS.veteran,
  CREW_DEFS.pcrew
];
var FIGUREHEAD_DEFS = {
  golden_tripod: {
    id: "golden_tripod",
    icon: "\u{1FA99}",
    costSilver: 220,
    costCores: 0,
    accentColor: 16765530,
    name: {
      "zh-TW": "\u91D1\u9F0E\u62DB\u8CA1\u5C0A\u50CF",
      "zh-CN": "\u91D1\u9F0E\u62DB\u8D22\u5C0A\u50CF",
      en: "Golden Tripod Fortune Figurehead"
    },
    desc: {
      "zh-TW": "\u91D1\u9F0E\u5CF6\u9322\u80FD\u901A\u795E\u6D3E\u9444\u9020\u7684\u938F\u91D1\u4E09\u8DB3\u5BF6\u9F0E\u8239\u9996\u50CF\uFF0C\u6240\u7D93\u6E2F\u5E02\u5546\u8CC8\u96F2\u96C6\uFF0C\u6C89\u8239\u6697\u8259\u4EA6\u96E3\u9003\u5176\u62DB\u8CA1\u9748\u97FB\u3002",
      "zh-CN": "\u91D1\u9F0E\u5C9B\u94B1\u80FD\u901A\u795E\u6D3E\u94F8\u9020\u7684\u938F\u91D1\u4E09\u8DB3\u5B9D\u9F0E\u8239\u9996\u50CF\uFF0C\u6240\u7ECF\u6E2F\u5E02\u5546\u8D3E\u4E91\u96C6\uFF0C\u6C89\u8239\u6697\u8231\u4EA6\u96BE\u9003\u5176\u62DB\u8D22\u7075\u97F5\u3002",
      en: "A gilded three-legged tripod forged by Jinding\u2019s Coin-Transcendent Sect\u2014drawing top market bids and gleaming plunder from every wave."
    },
    perkLabel: {
      "zh-TW": "\u8CE3\u8CA8\u6536\u76CA +12%\u30FB\u6253\u6488\u52AB\u63A0 +20%",
      "zh-CN": "\u5356\u8D27\u6536\u76CA +12%\u30FB\u6253\u635E\u52AB\u63A0 +20%",
      en: "+12% Trade Sell Price \xB7 +20% Plunder & Salvage"
    },
    tradeSellBonus: 0.12,
    plunderBonus: 0.2
  },
  azure_dragon: {
    id: "azure_dragon",
    icon: "\u{1F409}",
    costSilver: 380,
    costCores: 0,
    accentColor: 3462041,
    name: {
      "zh-TW": "\u9806\u5929\u9752\u9F8D\u9996\u50CF",
      "zh-CN": "\u987A\u5929\u9752\u9F99\u9996\u50CF",
      en: "Shuntian Azure Dragon Figurehead"
    },
    desc: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u9752\u5DDE\u8239\u5EE0\u5FA1\u96D5\u7684\u78A7\u9C57\u9752\u9F8D\u824F\u50CF\uFF0C\u9F8D\u9B1A\u5206\u6D6A\u3001\u9F8D\u76EE\u7834\u98A8\uFF0C\u4EE4\u65D7\u8266\u5288\u6CE2\u75BE\u99B3\u4E14\u8F49\u8235\u5982\u6E38\u9F8D\u3002",
      "zh-CN": "\u987A\u5929\u738B\u671D\u9752\u5DDE\u8239\u5382\u5FA1\u96D5\u7684\u78A7\u9CDE\u9752\u9F99\u824F\u50CF\uFF0C\u9F99\u987B\u5206\u6D6A\u3001\u9F99\u76EE\u7834\u98CE\uFF0C\u4EE4\u65D7\u8230\u5288\u6CE2\u75BE\u9A70\u4E14\u8F6C\u8235\u5982\u6E38\u9F99\u3002",
      en: "An imperial jade-scaled dragon prow carved at Qingzhou Shipyard, parting crosswinds for blistering speed and nimble helm turns."
    },
    perkLabel: {
      "zh-TW": "\u822A\u901F +12%\u30FB\u8F49\u5411 +15%",
      "zh-CN": "\u822A\u901F +12%\u30FB\u8F6C\u5411 +15%",
      en: "+12% Sailing Speed \xB7 +15% Turn Rate"
    },
    speedBonus: 0.12,
    turnBonus: 0.15
  },
  sakura_phoenix: {
    id: "sakura_phoenix",
    icon: "\u{1F525}",
    costSilver: 420,
    costCores: 0,
    accentColor: 16739146,
    name: {
      "zh-TW": "\u6708\u51FA\u6731\u96C0\u9CF3\u9996\u50CF",
      "zh-CN": "\u6708\u51FA\u6731\u96C0\u51E4\u9996\u50CF",
      en: "Moonrise Sakura Phoenix Figurehead"
    },
    desc: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u6708\u4EAC\u540D\u5320\u4EE5\u8D64\u9285\u6AFB\u6F06\u9444\u6210\u7684\u5C55\u7FFC\u6731\u96C0\u9996\u50CF\uFF0C\u71BE\u7FBD\u6620\u7D05\u8237\u5074\u7832\u9580\uFF0C\u6FC0\u767C\u731B\u70C8\u9F4A\u5C04\u8207\u75BE\u901F\u88DD\u586B\u3002",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u6708\u4EAC\u540D\u5320\u4EE5\u8D64\u94DC\u6A31\u6F06\u94F8\u6210\u7684\u5C55\u7FFC\u6731\u96C0\u9996\u50CF\uFF0C\u70BD\u7FBD\u6620\u7EA2\u8237\u4FA7\u70AE\u95E8\uFF0C\u6FC0\u53D1\u731B\u70C8\u9F50\u5C04\u4E0E\u75BE\u901F\u88C5\u586B\u3002",
      en: "A crimson-lacquered phoenix prow wrought in Tsukikyo, igniting broadside gunnery with scorching damage and rapid reloads."
    },
    perkLabel: {
      "zh-TW": "\u706B\u7832\u50B7\u5BB3 +16%\u30FB\u88DD\u586B\u901F\u5EA6 +12%",
      "zh-CN": "\u706B\u70AE\u4F24\u5BB3 +16%\u30FB\u88C5\u586B\u901F\u5EA6 +12%",
      en: "+16% Cannon Damage \xB7 +12% Reload Speed"
    },
    cannonDmgBonus: 0.16,
    reloadBonus: 0.12
  },
  jade_qilin: {
    id: "jade_qilin",
    icon: "\u{1F98C}",
    costSilver: 480,
    costCores: 1,
    accentColor: 6222550,
    name: {
      "zh-TW": "\u6625\u96E8\u93AE\u6D77\u9E92\u9E9F\u50CF",
      "zh-CN": "\u6625\u96E8\u9547\u6D77\u9E92\u9E9F\u50CF",
      en: "Chunyu Jade Qilin Figurehead"
    },
    desc: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u6625\u96E8\u5DE5\u574A\u5D4C\u4EE5\u7D14\u5316\u5996\u6838\u9748\u7389\u96D5\u6210\u7684\u78A7\u7389\u9E92\u9E9F\u50CF\uFF0C\u9748\u6C23\u6F64\u6FA4\u9F8D\u9AA8\uFF0C\u5927\u5E45\u589E\u539A\u8239\u9AD4\u4E26\u65BC\u822A\u884C\u9593\u81EA\u7652\u640D\u50B7\u3002",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u6625\u96E8\u5DE5\u574A\u5D4C\u4EE5\u7EAF\u5316\u5996\u6838\u7075\u7389\u96D5\u6210\u7684\u78A7\u7389\u9E92\u9E9F\u50CF\uFF0C\u7075\u6C14\u6DA6\u6CFD\u9F99\u9AA8\uFF0C\u5927\u5E45\u589E\u539A\u8239\u4F53\u5E76\u4E8E\u822A\u884C\u95F4\u81EA\u6108\u635F\u4F24\u3002",
      en: "A spirit-jade Qilin prow inlaid with a purified Demon Core in Chunyu, reinforcing the keel and steadily regenerating hull integrity at sea."
    },
    perkLabel: {
      "zh-TW": "\u8010\u4E45\u4E0A\u9650 +45\u30FB\u812B\u706B\u81EA\u7652 +3 HP/\u79D2",
      "zh-CN": "\u8010\u4E45\u4E0A\u9650 +45\u30FB\u8131\u706B\u81EA\u6108 +3 HP/\u79D2",
      en: "+45 Max Hull HP \xB7 +3 HP/s Passive Regen"
    },
    maxHpBonus: 45,
    regenPerSec: 3
  },
  boreal_leviathan: {
    id: "boreal_leviathan",
    icon: "\u2744\uFE0F",
    costSilver: 650,
    costCores: 2,
    accentColor: 6809849,
    name: {
      "zh-TW": "\u5317\u6E9F\u7384\u9F8D\u93AE\u5996\u50CF",
      "zh-CN": "\u5317\u6E9F\u7384\u9F99\u9547\u5996\u50CF",
      en: "Boreal Leviathan Ward Figurehead"
    },
    desc: {
      "zh-TW": "\u9756\u5317\u56DB\u570B\u806F\u9632\u4EE5\u96D9\u679A\u5BD2\u5317\u5996\u6838\u8207\u7384\u9435\u5408\u9444\u7684\u93AE\u6D77\u7384\u9F8D\u9996\u50CF\uFF0C\u5BD2\u971C\u7D50\u754C\u5E87\u8B77\u8239\u8EAB\uFF0C\u5C08\u7834\u5317\u6E9F\u5996\u8266\u8207\u50B3\u5947\u5DE8\u7378\u4E4B\u9C57\u7532\u3002",
      "zh-CN": "\u9756\u5317\u56DB\u56FD\u8054\u9632\u4EE5\u53CC\u679A\u5BD2\u5317\u5996\u6838\u4E0E\u7384\u94C1\u5408\u94F8\u7684\u9547\u6D77\u7384\u9F99\u9996\u50CF\uFF0C\u5BD2\u971C\u7ED3\u754C\u5E87\u62A4\u8239\u8EAB\uFF0C\u4E13\u7834\u5317\u6E9F\u5996\u8230\u4E0E\u4F20\u5947\u5DE8\u517D\u4E4B\u9CDE\u7532\u3002",
      en: "Forged by the Jingbei Coalition from black iron and twin Demon Cores\u2014warding off incoming fire while shattering demon warships and sea bosses."
    },
    perkLabel: {
      "zh-TW": "\u5C0D\u5996\u8266\u8207\u9996\u9818\u50B7\u5BB3 +22%\u30FB\u6E1B\u50B7 +15%",
      "zh-CN": "\u5BF9\u5996\u8230\u4E0E\u9996\u9886\u4F24\u5BB3 +22%\u30FB\u51CF\u4F24 +15%",
      en: "+22% Boss & Demon Damage \xB7 +15% Damage Reduction"
    },
    bossDmgBonus: 0.22,
    dmgReduction: 0.15
  }
};
var FIGUREHEAD_LIST = [
  FIGUREHEAD_DEFS.golden_tripod,
  FIGUREHEAD_DEFS.azure_dragon,
  FIGUREHEAD_DEFS.sakura_phoenix,
  FIGUREHEAD_DEFS.jade_qilin,
  FIGUREHEAD_DEFS.boreal_leviathan
];
var MAX_ESCORTS = 3;
var ESCORT_DEFS = {
  trade_escort: {
    id: "trade_escort",
    name: {
      "zh-TW": "\u5546\u904B\u8B77\u885B\u93E2\u8239",
      "zh-CN": "\u5546\u8FD0\u62A4\u536B\u9556\u8239",
      en: "Merchant Escort"
    },
    desc: {
      "zh-TW": "\u64F4\u5145 16 \u8259\u5BB9\u4E26\u65BC\u9047\u8972\u6642\u9F4A\u5C04\u63A9\u8B77",
      "zh-CN": "\u6269\u5145 16 \u8231\u5BB9\u5E76\u4E8E\u9047\u88AD\u65F6\u9F50\u5C04\u63A9\u62A4",
      en: "+16 cargo hold & defensive broadside cover"
    },
    cost: 350,
    cargoBonus: 16,
    cannonDmg: 16,
    fireInterval: 4.5
  },
  war_escort: {
    id: "war_escort",
    name: {
      "zh-TW": "\u6230\u5217\u7A81\u64CA\u8B77\u8266",
      "zh-CN": "\u6218\u5217\u7A81\u51FB\u62A4\u8230",
      en: "War Escort Frigate"
    },
    desc: {
      "zh-TW": "\u4E3B\u52D5\u7832\u64CA\u9130\u8FD1\u6D77\u76DC\u8207\u5BD2\u5317\u5996\u8266\uFF0C\u64F4\u5145 6 \u8259\u5BB9",
      "zh-CN": "\u4E3B\u52A8\u70AE\u51FB\u90BB\u8FD1\u6D77\u76D7\u4E0E\u5BD2\u5317\u5996\u8230\uFF0C\u6269\u5145 6 \u8231\u5BB9",
      en: "Active broadside support vs pirates & demons (+6 hold)"
    },
    cost: 550,
    cargoBonus: 6,
    cannonDmg: 26,
    fireInterval: 3.2
  },
  fast_clipper: {
    id: "fast_clipper",
    name: {
      "zh-TW": "\u75BE\u98A8\u65A5\u5019\u98DB\u5E06",
      "zh-CN": "\u75BE\u98CE\u65A5\u5019\u98DE\u5E06",
      en: "Swift Clipper Escort"
    },
    desc: {
      "zh-TW": "\u8F15\u6377\u65A5\u5019\u98DB\u5E06\u9818\u822A\uFF0C\u8266\u968A\u822A\u901F +8%\u3001\u8259\u5BB9 +10\uFF0C\u9060\u8DDD\u6E38\u64CA\u63A9\u8B77",
      "zh-CN": "\u8F7B\u6377\u65A5\u5019\u98DE\u5E06\u9886\u822A\uFF0C\u8230\u961F\u822A\u901F +8%\u3001\u8231\u5BB9 +10\uFF0C\u8FDC\u8DDD\u6E38\u51FB\u63A9\u62A4",
      en: "Fleet speed +8%, +10 cargo hold & long-range skirmish cover"
    },
    cost: 480,
    cargoBonus: 10,
    cannonDmg: 10,
    fireInterval: 4.5,
    range: 220,
    speedBonus: 0.08
  },
  fire_frigate: {
    id: "fire_frigate",
    name: {
      "zh-TW": "\u6625\u96E8\u706B\u6CB9\u7832\u8266",
      "zh-CN": "\u6625\u96E8\u706B\u6CB9\u70AE\u8230",
      en: "Fire-Shot Frigate Escort"
    },
    desc: {
      "zh-TW": "\u6EFF\u8F09\u6625\u96E8\u6A13\u731B\u706B\u6CB9\u5F48\uFF0C\u9060\u8DDD\u81EA\u52D5\u9F4A\u5C04\u9EDE\u71C3\u6575\u8266\uFF0C\u8259\u5BB9 +6",
      "zh-CN": "\u6EE1\u8F7D\u6625\u96E8\u697C\u731B\u706B\u6CB9\u5F39\uFF0C\u8FDC\u8DDD\u81EA\u52A8\u9F50\u5C04\u70B9\u71C3\u654C\u8230\uFF0C\u8231\u5BB9 +6",
      en: "Auto-fires incendiary fire-shot volleys up to 280m (+6 hold)"
    },
    cost: 680,
    cargoBonus: 6,
    cannonDmg: 26,
    fireInterval: 3.4,
    range: 280,
    inflictsBurnSec: 3.5
  },
  iron_bastion: {
    id: "iron_bastion",
    name: {
      "zh-TW": "\u9756\u5317\u9435\u7532\u8B77\u885B\u8266",
      "zh-CN": "\u9756\u5317\u94C1\u7532\u62A4\u536B\u8230",
      en: "Ironclad Bastion Escort"
    },
    desc: {
      "zh-TW": "\u91CD\u7532\u9435\u8266\u8B77\u885B\u5074\u7FFC\uFF0C\u8266\u968A\u8010\u4E45 +60\u3001\u6E1B\u50B7 +8%\u3001\u8259\u5BB9 +8",
      "zh-CN": "\u91CD\u7532\u94C1\u8230\u62A4\u536B\u4FA7\u7FFC\uFF0C\u8230\u961F\u8010\u4E45 +60\u3001\u51CF\u4F24 +8%\u3001\u8231\u5BB9 +8",
      en: "Fleet Max HP +60, incoming DMG -8%, +8 cargo hold & heavy broadsides"
    },
    cost: 760,
    cargoBonus: 8,
    cannonDmg: 24,
    fireInterval: 3.6,
    range: 260,
    maxHpBonus: 60,
    dmgReduction: 0.08
  }
};
var ESCORT_LIST = [
  ESCORT_DEFS.trade_escort,
  ESCORT_DEFS.war_escort,
  ESCORT_DEFS.fast_clipper,
  ESCORT_DEFS.fire_frigate,
  ESCORT_DEFS.iron_bastion
];
var SECT_SKILLS = {
  wealth_aura: {
    id: "wealth_aura",
    name: {
      "zh-TW": "\u300A\u8CA1\u6C23\u901A\u795E\u300B",
      "zh-CN": "\u300A\u8D22\u6C14\u901A\u795E\u300B",
      en: "Aura of Sovereign Wealth"
    },
    sectName: {
      "zh-TW": "\u9322\u80FD\u901A\u795E\u6D3E",
      "zh-CN": "\u94B1\u80FD\u901A\u795E\u6D3E",
      en: "Coin-Transcendent Sect"
    },
    desc: {
      "zh-TW": "\u88AB\u52D5\uFF1A\u6240\u6709\u6E2F\u53E3\u8CE3\u51FA\u8CA8\u7269\u5229\u6F64\u984D\u5916 +20%",
      "zh-CN": "\u88AB\u52A8\uFF1A\u6240\u6709\u6E2F\u53E3\u5356\u51FA\u8D27\u7269\u5229\u6DA6\u989D\u5916 +20%",
      en: "Passive: +20% trade sell price at all ports."
    },
    cooldown: 0,
    passive: true,
    color: "#f4c152"
  },
  tiangong_volley: {
    id: "tiangong_volley",
    name: {
      "zh-TW": "\u300A\u5929\u5DE5\u9023\u73E0\u9283\u300B",
      "zh-CN": "\u300A\u5929\u5DE5\u8FDE\u73E0\u94F3\u300B",
      en: "Tiangong Repeating Volley"
    },
    sectName: {
      "zh-TW": "\u5929\u5DE5\u95A3",
      "zh-CN": "\u5929\u5DE5\u9601",
      en: "Tiangong Artificer Pavilion"
    },
    desc: {
      "zh-TW": "\u671D\u6700\u8FD1\u6575\u8239\u9F4A\u5C04\u4E94\u767C\u5929\u5DE5\u6A5F\u95DC\u706B\u9283\uFF0C\u9020\u6210 45 \u9EDE\u7A7F\u7532\u50B7\u5BB3\uFF08\u5C04\u7A0B 210\uFF09",
      "zh-CN": "\u671D\u6700\u8FD1\u654C\u8239\u9F50\u5C04\u4E94\u53D1\u5929\u5DE5\u673A\u5173\u706B\u94F3\uFF0C\u9020\u6210 45 \u70B9\u7A7F\u7532\u4F24\u5BB3\uFF08\u5C04\u7A0B 210\uFF09",
      en: "Fires a 5-round mechanical volley at nearest foe within 210u for 45 damage."
    },
    cooldown: 14,
    passive: false,
    color: "#ff8b3d"
  },
  shushan_thunder: {
    id: "shushan_thunder",
    name: {
      "zh-TW": "\u300A\u8700\u5C71\u5FA1\u528D\u96F7\u8A23\u300B",
      "zh-CN": "\u300A\u8700\u5C71\u5FA1\u5251\u96F7\u8BC0\u300B",
      en: "Shushan Sword-Thunder Mantra"
    },
    sectName: {
      "zh-TW": "\u8700\u5C71\u6D3E",
      "zh-CN": "\u8700\u5C71\u6D3E",
      en: "Mount Shu Sword Sect"
    },
    desc: {
      "zh-TW": "\u5FA1\u528D\u5F15\u4E5D\u5929\u96F7\u9706\u5288\u5411 220 \u7BC4\u570D\u5167\u6700\u8FD1\u6575\u8239\uFF0C\u9020\u6210 55 \u9EDE\u96F7\u64CA\u50B7\u5BB3",
      "zh-CN": "\u5FA1\u5251\u5F15\u4E5D\u5929\u96F7\u9706\u5288\u5411 220 \u8303\u56F4\u5185\u6700\u8FD1\u654C\u8239\uFF0C\u9020\u6210 55 \u70B9\u96F7\u51FB\u4F24\u5BB3",
      en: "Summons a sword-thunder strike on nearest enemy within 220u for 55 damage."
    },
    cooldown: 15,
    passive: false,
    color: "#58d5ff"
  },
  qimen_wind: {
    id: "qimen_wind",
    name: {
      "zh-TW": "\u300A\u5947\u9580\u501F\u98A8\u9663\u300B",
      "zh-CN": "\u300A\u5947\u95E8\u501F\u98CE\u9635\u300B",
      en: "Qimen Borrowed-Gale Array"
    },
    sectName: {
      "zh-TW": "\u6587\u8056\u66F8\u9662",
      "zh-CN": "\u6587\u5723\u4E66\u9662",
      en: "Sage-Academy of Letters"
    },
    desc: {
      "zh-TW": "\u5947\u9580\u9041\u7532\u501F\u516B\u65B9\u9806\u98A8\uFF0C6 \u79D2\u5167\u822A\u901F\u63D0\u5347 +45% \u4E26\u7121\u8996\u9006\u98A8",
      "zh-CN": "\u5947\u95E8\u9041\u7532\u501F\u516B\u65B9\u987A\u98CE\uFF0C6 \u79D2\u5185\u822A\u901F\u63D0\u5347 +45% \u5E76\u65E0\u89C6\u9006\u98CE",
      en: "Channels Qimen tailwinds: +45% speed & ignores headwind for 6s."
    },
    cooldown: 16,
    passive: false,
    color: "#6bf0b8"
  },
  kagemoon_slash: {
    id: "kagemoon_slash",
    name: {
      "zh-TW": "\u300A\u5F71\u6708\u62D4\u5200\u65AC\u6D6A\u300B",
      "zh-CN": "\u300A\u5F71\u6708\u62D4\u5200\u65A9\u6D6A\u300B",
      en: "Kagemoon Wave-Severing Draw"
    },
    sectName: {
      "zh-TW": "\u5F71\u6708\u6D3E",
      "zh-CN": "\u5F71\u6708\u6D3E",
      en: "Shadow-Moon Iai School"
    },
    desc: {
      "zh-TW": "\u65AC\u51FA\u5F27\u6708\u5200\u6C23\u6A6B\u6383 155 \u7BC4\u570D\u5167\u6575\u8239\uFF0C\u9020\u6210 60 \u9EDE\u50B7\u5BB3\u4E26\u4EE4\u5176\u6E1B\u901F",
      "zh-CN": "\u65A9\u51FA\u5F27\u6708\u5200\u6C14\u6A2A\u626B 155 \u8303\u56F4\u5185\u654C\u8239\uFF0C\u9020\u6210 60 \u70B9\u4F24\u5BB3\u5E76\u4EE4\u5176\u51CF\u901F",
      en: "Slashes a crescent wave within 155u for 60 damage and slows target."
    },
    cooldown: 14,
    passive: false,
    color: "#c58cff"
  },
  thunderbolt_blast: {
    id: "thunderbolt_blast",
    name: {
      "zh-TW": "\u300A\u9739\u9742\u9A5A\u6FE4\u96F7\u300B",
      "zh-CN": "\u300A\u9739\u96F3\u60CA\u6D9B\u96F7\u300B",
      en: "Thunderbolt Surge Mines"
    },
    sectName: {
      "zh-TW": "\u9739\u9742\u5802",
      "zh-CN": "\u9739\u96F3\u5802",
      en: "Thunderbolt Hall"
    },
    desc: {
      "zh-TW": "\u5F15\u7206\u9739\u9742\u706B\u96F7\u9707\u76EA\u5468\u8EAB 165 \u6D77\u57DF\u6240\u6709\u6575\u8239\uFF0C\u5404\u9020\u6210 50 \u9EDE\u7BC4\u570D\u50B7\u5BB3",
      "zh-CN": "\u5F15\u7206\u9739\u96F3\u706B\u96F7\u9707\u8361\u5468\u8EAB 165 \u6D77\u57DF\u6240\u6709\u654C\u8239\uFF0C\u5404\u9020\u6210 50 \u70B9\u8303\u56F4\u4F24\u5BB3",
      en: "Detonates thunder charges around 165u hitting all nearby foes for 50 AoE damage."
    },
    cooldown: 15,
    passive: false,
    color: "#ff5548"
  },
  blacktide_fury: {
    id: "blacktide_fury",
    name: {
      "zh-TW": "\u300A\u6012\u6FE4\u72C2\u64CA\u300B",
      "zh-CN": "\u300A\u6012\u6D9B\u72C2\u51FB\u300B",
      en: "Blacktide Raging Broadside"
    },
    sectName: {
      "zh-TW": "\u6D77\u76DC\u738B\u76DF",
      "zh-CN": "\u6D77\u76D7\u738B\u76DF",
      en: "Pirate Kings League"
    },
    desc: {
      "zh-TW": "\u71C3\u8D77\u9ED1\u6F6E\u6230\u610F\uFF0C\u7ACB\u5373\u91CD\u7F6E\u5DE6\u53F3\u8237\u706B\u7832\u88DD\u586B\u4E26\u56DE\u5FA9 28 \u9EDE\u8239\u9AD4\uFF0C\u4E14\u9707\u50B7\u8FD1\u8EAB\u6575\u8239",
      "zh-CN": "\u71C3\u8D77\u9ED1\u6F6E\u6218\u610F\uFF0C\u7ACB\u5373\u91CD\u7F6E\u5DE6\u53F3\u8237\u706B\u70AE\u88C5\u586B\u5E76\u56DE\u590D 28 \u70B9\u8239\u4F53\uFF0C\u4E14\u9707\u4F24\u8FD1\u8EAB\u654C\u8239",
      en: "Ignites Blacktide fury: instantly reloads both broadsides, repairs 28 HP, and blasts nearby foes."
    },
    cooldown: 14,
    passive: false,
    color: "#e03e52"
  }
};
var TRADE_GOODS = {
  sea_salt: {
    id: "sea_salt",
    name: {
      "zh-TW": "\u7CBE\u88FD\u6D77\u9E7D",
      "zh-CN": "\u7CBE\u5236\u6D77\u76D0",
      en: "Refined Sea Salt"
    },
    desc: {
      "zh-TW": "\u91D1\u9F0E\u5CF6\u5916\u74B0\u9E7D\u7530\u65E5\u66EC\u7D50\u6676\u7684\u96EA\u767D\u5B98\u9E7D\uFF0C\u5167\u9678\u5404\u570B\u6C11\u751F\u8207\u8ECD\u9700\u5FC5\u5099\u3002",
      "zh-CN": "\u91D1\u9F0E\u5C9B\u5916\u73AF\u76D0\u7530\u65E5\u6652\u7ED3\u6676\u7684\u96EA\u767D\u5B98\u76D0\uFF0C\u5185\u9646\u5404\u56FD\u6C11\u751F\u4E0E\u519B\u9700\u5FC5\u5907\u3002",
      en: "Snow-white solar salt crystallized along Jinding Island\u2019s outer pans, vital for inland granaries and armies."
    },
    basePrice: 28,
    originKingdom: "republic",
    category: "provision",
    icon: "\u{1F9C2}"
  },
  deep_elixir: {
    id: "deep_elixir",
    name: {
      "zh-TW": "\u6D77\u5E95\u88DC\u6C23\u6563",
      "zh-CN": "\u6D77\u5E95\u8865\u6C14\u6563",
      en: "Deep-Sea Qi Powder"
    },
    desc: {
      "zh-TW": "\u63A1\u91D1\u9F0E\u5167\u6D77\u6DF1\u8655\u9748\u73CA\u8207\u6D77\u53C3\u7149\u88FD\u7684\u88DC\u6C23\u826F\u65B9\uFF0C\u5317\u5883\u884C\u4F0D\u8207\u6B66\u4EBA\u722D\u76F8\u63A1\u8CB7\u3002",
      "zh-CN": "\u91C7\u91D1\u9F0E\u5185\u6D77\u6DF1\u5904\u7075\u73CA\u4E0E\u6D77\u53C2\u70BC\u5236\u7684\u8865\u6C14\u826F\u65B9\uFF0C\u5317\u5883\u884C\u4F0D\u4E0E\u6B66\u4EBA\u4E89\u76F8\u91C7\u4E70\u3002",
      en: "Restorative tonic ground from inner-lagoon spirit coral and sea ginseng, prized by northern garrisons."
    },
    basePrice: 64,
    originKingdom: "republic",
    category: "provision",
    icon: "\u{1F9EA}"
  },
  merchant_brocade: {
    id: "merchant_brocade",
    name: {
      "zh-TW": "\u6D77\u5546\u9326\u888D",
      "zh-CN": "\u6D77\u5546\u9526\u888D",
      en: "Merchant Gold-Thread Robe"
    },
    desc: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u91D1\u7DDA\u7E54\u9020\u7684\u5BCC\u8CB4\u83EF\u670D\uFF0C\u8863\u895F\u6697\u7E61\u9285\u9322\u7D0B\uFF0C\u5F70\u986F\u842C\u6D0B\u8C6A\u5546\u8EAB\u5206\u3002",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u91D1\u7EBF\u7EC7\u9020\u7684\u5BCC\u8D35\u534E\u670D\uFF0C\u8863\u895F\u6697\u7EE3\u94DC\u94B1\u7EB9\uFF0C\u5F70\u663E\u4E07\u6D0B\u8C6A\u5546\u8EAB\u5206\u3002",
      en: "Opulent Republic vestments woven with gold bullion thread and subtle coin motifs."
    },
    basePrice: 115,
    originKingdom: "republic",
    category: "luxury",
    icon: "\u{1F458}"
  },
  canal_rice: {
    id: "canal_rice",
    name: {
      "zh-TW": "\u6F15\u7C73",
      "zh-CN": "\u6F15\u7C73",
      en: "Imperial Canal Rice"
    },
    desc: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u6C5F\u5357\u6C83\u91CE\u7D93\u5927\u904B\u6CB3\u532F\u96C6\u9752\u5DDE\u7684\u98FD\u6EFF\u7CBE\u7C73\uFF0C\u652F\u6490\u56DB\u6D77\u8ECD\u6C11\u53E3\u7CE7\u3002",
      "zh-CN": "\u987A\u5929\u738B\u671D\u6C5F\u5357\u6C83\u91CE\u7ECF\u5927\u8FD0\u6CB3\u6C47\u96C6\u9752\u5DDE\u7684\u9971\u6EE1\u7CBE\u7C73\uFF0C\u652F\u6491\u56DB\u6D77\u519B\u6C11\u53E3\u7CAE\u3002",
      en: "Plump grain barged down the Grand Canal to Qingzhou, feeding port cities and frontier fortresses alike."
    },
    basePrice: 24,
    originKingdom: "shuntian",
    category: "provision",
    icon: "\u{1F33E}"
  },
  silk_bolt: {
    id: "silk_bolt",
    name: {
      "zh-TW": "\u9326\u7DDE\u5E03\u5339",
      "zh-CN": "\u9526\u7F0E\u5E03\u5339",
      en: "Silk Brocade Bolt"
    },
    desc: {
      "zh-TW": "\u9806\u5929\u7E54\u9020\u5C40\u51FA\u54C1\u7684\u96F2\u971E\u9326\u7DDE\uFF0C\u8272\u6FA4\u6D41\u5149\u6EA2\u5F69\uFF0C\u5728\u91D1\u9F0E\u8207\u6708\u4EAC\u7686\u50F9\u503C\u9023\u57CE\u3002",
      "zh-CN": "\u987A\u5929\u7EC7\u9020\u5C40\u51FA\u54C1\u7684\u4E91\u971E\u9526\u7F0E\uFF0C\u8272\u6CFD\u6D41\u5149\u6EA2\u5F69\uFF0C\u5728\u91D1\u9F0E\u4E0E\u6708\u4EAC\u7686\u4EF7\u503C\u8FDE\u57CE\u3002",
      en: "Lustrous cloud-pattern silk woven on Shuntian imperial looms, coveted across Jinding and Tsukikyo."
    },
    basePrice: 86,
    originKingdom: "shuntian",
    category: "luxury",
    icon: "\u{1F9F5}"
  },
  kiln_porcelain: {
    id: "kiln_porcelain",
    name: {
      "zh-TW": "\u53E4\u7AAF\u74F7\u74F6",
      "zh-CN": "\u53E4\u7A91\u74F7\u74F6",
      en: "Ancient-Kiln Porcelain"
    },
    desc: {
      "zh-TW": "\u9806\u5929\u5B98\u7AAF\u9752\u82B1\u8207\u5929\u9752\u91C9\u73CD\u54C1\uFF0C\u8584\u5982\u87EC\u7FFC\u3001\u8072\u5982\u78EC\u9CF4\uFF0C\u6D77\u5916\u738B\u516C\u7AF6\u76F8\u6536\u85CF\u3002",
      "zh-CN": "\u987A\u5929\u5B98\u7A91\u9752\u82B1\u4E0E\u5929\u9752\u91C9\u73CD\u54C1\uFF0C\u8584\u5982\u8749\u7FFC\u3001\u58F0\u5982\u78EC\u9E23\uFF0C\u6D77\u5916\u738B\u516C\u7ADE\u76F8\u6536\u85CF\u3002",
      en: "Translucent celadon and cobalt-blue vessels from Shuntian royal kilns that chime like jade."
    },
    basePrice: 135,
    originKingdom: "shuntian",
    category: "luxury",
    icon: "\u{1F3FA}"
  },
  fushan_iron: {
    id: "fushan_iron",
    name: {
      "zh-TW": "\u91DC\u5C71\u7384\u9435",
      "zh-CN": "\u91DC\u5C71\u7384\u94C1",
      en: "Fushan Black Iron"
    },
    desc: {
      "zh-TW": "\u9F8D\u5317\u91DC\u5C71\u7926\u8108\u6DF1\u8655\u935B\u51FA\u7684\u6C89\u91CD\u7384\u9435\u9320\uFF0C\u662F\u9444\u9020\u540D\u5200\u3001\u91CD\u7832\u8207\u9435\u6BBC\u8239\u7684\u4E0A\u4E58\u9748\u6750\u3002",
      "zh-CN": "\u9F99\u5317\u91DC\u5C71\u77FF\u8109\u6DF1\u5904\u953B\u51FA\u7684\u6C89\u91CD\u7384\u94C1\u952D\uFF0C\u662F\u94F8\u9020\u540D\u5200\u3001\u91CD\u70AE\u4E0E\u94C1\u58F3\u8239\u7684\u4E0A\u4E58\u7075\u6750\u3002",
      en: "Dense dark-iron ingots smelted near Longbei, indispensable for masterwork blades, cannons, and ironclads."
    },
    basePrice: 95,
    originKingdom: "shuntian",
    category: "ore",
    icon: "\u26CF\uFE0F"
  },
  hanakasumi_sake: {
    id: "hanakasumi_sake",
    name: {
      "zh-TW": "\u82B1\u971E\u79D8\u91C0",
      "zh-CN": "\u82B1\u971E\u79D8\u917F",
      en: "Hanakasumi Blossom Sake"
    },
    desc: {
      "zh-TW": "\u6708\u4EAC\u516B\u91CD\u6AFB\u82B1\u74E3\u8207\u9748\u6CC9\u96EA\u6C34\u5C01\u91C0\u7684\u540D\u9152\uFF0C\u5165\u53E3\u6E05\u51BD\u56DE\u7518\uFF0C\u8C6A\u4FE0\u8207\u6D77\u76DC\u7686\u55DC\u4E4B\u5982\u547D\u3002",
      "zh-CN": "\u6708\u4EAC\u516B\u91CD\u6A31\u82B1\u74E3\u4E0E\u7075\u6CC9\u96EA\u6C34\u5C01\u917F\u7684\u540D\u9152\uFF0C\u5165\u53E3\u6E05\u51BD\u56DE\u7518\uFF0C\u8C6A\u4FA0\u4E0E\u6D77\u76D7\u7686\u55DC\u4E4B\u5982\u547D\u3002",
      en: "Fragrant sakura-infused sake brewed with Tsukikyo snowmelt, adored in taverns from Qingzhou to Blacktide."
    },
    basePrice: 78,
    originKingdom: "moonrise",
    category: "provision",
    icon: "\u{1F376}"
  },
  yukimi_wagashi: {
    id: "yukimi_wagashi",
    name: {
      "zh-TW": "\u96EA\u898B\u83D3\u5B50",
      "zh-CN": "\u96EA\u89C1\u83D3\u5B50",
      en: "Yukimi Snow Confections"
    },
    desc: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u5BAE\u5EF7\u8336\u9053\u7CBE\u88FD\u7684\u548C\u83D3\u5B50\uFF0C\u4EE5\u5BD2\u6885\u871C\u5C01\u5B58\uFF0C\u4E45\u822A\u4E0D\u58DE\u4E14\u80FD\u5B89\u5B9A\u5FC3\u795E\u3002",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u5BAB\u5EF7\u8336\u9053\u7CBE\u5236\u7684\u548C\u83D3\u5B50\uFF0C\u4EE5\u5BD2\u6885\u871C\u5C01\u5B58\uFF0C\u4E45\u822A\u4E0D\u574F\u4E14\u80FD\u5B89\u5B9A\u5FC3\u795E\u3002",
      en: "Delicate Moonrise tea-ceremony sweets glazed in winter-plum honey to endure long ocean crossings."
    },
    basePrice: 46,
    originKingdom: "moonrise",
    category: "provision",
    icon: "\u{1F361}"
  },
  ginmi_silver: {
    id: "ginmi_silver",
    name: {
      "zh-TW": "\u9280\u898B\u5C71\u9280\u9320",
      "zh-CN": "\u94F6\u89C1\u5C71\u94F6\u952D",
      en: "Ginmi Mountain Silver Ingots"
    },
    desc: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u9280\u898B\u5C71\u5B98\u7926\u63D0\u7149\u7684\u9AD8\u7D14\u5EA6\u4E01\u9280\uFF0C\u6210\u8272\u6975\u4F73\uFF0C\u70BA\u91D1\u9F0E\u9322\u838A\u6700\u611B\u786C\u901A\u8CA8\u3002",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u94F6\u89C1\u5C71\u5B98\u77FF\u63D0\u70BC\u7684\u9AD8\u7EAF\u5EA6\u4E01\u94F6\uFF0C\u6210\u8272\u6781\u4F73\uFF0C\u4E3A\u91D1\u9F0E\u94B1\u5E84\u6700\u7231\u786C\u901A\u8D27\u3002",
      en: "High-purity stamped silver bullion mined from Mount Ginmi, eagerly cleared by Jinding counting houses."
    },
    basePrice: 155,
    originKingdom: "moonrise",
    category: "ore",
    icon: "\u{1FA99}"
  },
  peach_panacea: {
    id: "peach_panacea",
    name: {
      "zh-TW": "\u6843\u6797\u9748\u85E5",
      "zh-CN": "\u6843\u6797\u7075\u836F",
      en: "Peach-Grove Panacea"
    },
    desc: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u5357\u5DBA\u767E\u5E74\u6843\u6797\u51DD\u9732\u7149\u6210\u7684\u7642\u50B7\u8056\u85E5\uFF0C\u5C0D\u5200\u528D\u706B\u5668\u5275\u50B7\u8207\u5BD2\u6BD2\u5947\u6548\u975E\u51E1\u3002",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u5357\u5CAD\u767E\u5E74\u6843\u6797\u51DD\u9732\u70BC\u6210\u7684\u7597\u4F24\u5723\u836F\uFF0C\u5BF9\u5200\u5251\u706B\u5668\u521B\u4F24\u4E0E\u5BD2\u6BD2\u5947\u6548\u975E\u51E1\u3002",
      en: "Miraculous healing balm distilled in Changfeng\u2019s ancient peach groves, curing shrapnel wounds and frost-bane."
    },
    basePrice: 92,
    originKingdom: "changfeng",
    category: "provision",
    icon: "\u{1F351}"
  },
  gold_sand: {
    id: "gold_sand",
    name: {
      "zh-TW": "\u91D1\u74E0\u5DBA\u91D1\u7802",
      "zh-CN": "\u91D1\u74E0\u5CAD\u91D1\u7802",
      en: "Jinhu Ridge Gold Sand"
    },
    desc: {
      "zh-TW": "\u6625\u96E8\u57CE\u5167\u9678\u91D1\u74E0\u5DBA\u6DD8\u6D17\u51FA\u7684\u7480\u74A8\u539F\u751F\u91D1\u7802\uFF0C\u5404\u5927\u8CA1\u95A5\u8207\u9322\u838A\u722D\u76F8\u6536\u514C\u3002",
      "zh-CN": "\u6625\u96E8\u57CE\u5185\u9646\u91D1\u74E0\u5CAD\u6DD8\u6D17\u51FA\u7684\u7480\u74A8\u539F\u751F\u91D1\u7802\uFF0C\u5404\u5927\u8D22\u9600\u4E0E\u94B1\u5E84\u4E89\u76F8\u6536\u5151\u3002",
      en: "Glittering alluvial gold dust panned from Jinhu Ridge behind Chunyu City, prized by bullion syndicates."
    },
    basePrice: 148,
    originKingdom: "changfeng",
    category: "ore",
    icon: "\u2728"
  },
  demon_core_good: {
    id: "demon_core_good",
    name: {
      "zh-TW": "\u5BD2\u5317\u5996\u6838",
      "zh-CN": "\u5BD2\u5317\u5996\u6838",
      en: "Northern Demon Core"
    },
    desc: {
      "zh-TW": "\u9756\u5317\u6230\u7DDA\u65AC\u6BBA\u5317\u6E9F\u5996\u7269\u6240\u5F97\u7684\u51B0\u85CD\u6676\u6838\uFF0C\u860A\u542B\u78C5\u7934\u7570\u529B\uFF0C\u66F8\u9662\u8207\u7149\u5668\u5E2B\u91CD\u91D1\u6C42\u8CFC\u3002",
      "zh-CN": "\u9756\u5317\u6218\u7EBF\u65A9\u6740\u5317\u6E9F\u5996\u7269\u6240\u5F97\u7684\u51B0\u84DD\u6676\u6838\uFF0C\u8574\u542B\u78C5\u7934\u5F02\u529B\uFF0C\u4E66\u9662\u4E0E\u70BC\u5668\u5E08\u91CD\u91D1\u6C42\u8D2D\u3002",
      en: "Frost-blue crystalline core wrested from northern sea-fiends; academies and artificers pay handsomely to study it."
    },
    basePrice: 195,
    originKingdom: "coalition",
    category: "relic",
    icon: "\u{1F52E}"
  },
  night_pearl: {
    id: "night_pearl",
    name: {
      "zh-TW": "\u5996\u754C\u591C\u660E\u73E0",
      "zh-CN": "\u5996\u754C\u591C\u660E\u73E0",
      en: "Yokai-Realm Night Pearl"
    },
    desc: {
      "zh-TW": "\u81EA\u5BD2\u5317\u6975\u6DF5\u6D41\u51FA\u7684\u5947\u7570\u660E\u73E0\uFF0C\u6697\u591C\u751F\u8F1D\u5982\u6EFF\u6708\uFF0C\u9023\u9ED1\u6F6E\u6D77\u76DC\u738B\u4EA6\u5782\u6D8E\u4E09\u5C3A\u3002",
      "zh-CN": "\u81EA\u5BD2\u5317\u6781\u6E0A\u6D41\u51FA\u7684\u5947\u5F02\u660E\u73E0\uFF0C\u6697\u591C\u751F\u8F89\u5982\u6EE1\u6708\uFF0C\u8FDE\u9ED1\u6F6E\u6D77\u76D7\u738B\u4EA6\u5782\u6D8E\u4E09\u5C3A\u3002",
      en: "An abyssal luminescent orb from beyond the northern ice shelf that glows like a captive full moon."
    },
    basePrice: 230,
    originKingdom: "coalition",
    category: "relic",
    icon: "\u{1F315}"
  },
  south_pearl: {
    id: "south_pearl",
    name: {
      "zh-TW": "\u5357\u6D77\u73CD\u73E0",
      "zh-CN": "\u5357\u6D77\u73CD\u73E0",
      en: "South-Sea Lustrous Pearl"
    },
    desc: {
      "zh-TW": "\u9ED1\u6F6E\u6697\u7901\u6DF1\u6D77\u5DE8\u868C\u5B55\u80B2\u7684\u6E3E\u5713\u5357\u73E0\uFF0C\u7C89\u5149\u7469\u6F64\uFF0C\u9806\u5929\u8207\u6708\u51FA\u8CB4\u80C4\u5343\u91D1\u96E3\u6C42\u3002",
      "zh-CN": "\u9ED1\u6F6E\u6697\u7901\u6DF1\u6D77\u5DE8\u868C\u5B55\u80B2\u7684\u6D51\u5706\u5357\u73E0\uFF0C\u7C89\u5149\u83B9\u6DA6\uFF0C\u987A\u5929\u4E0E\u6708\u51FA\u8D35\u80C4\u5343\u91D1\u96BE\u6C42\u3002",
      en: "Rose-sheened pearls harvested from perilous Blacktide reef clams, coveted by nobles in Qingzhou and Tsukikyo."
    },
    basePrice: 140,
    originKingdom: "outlaw",
    category: "luxury",
    icon: "\u{1F9AA}"
  },
  plundered_gems: {
    id: "plundered_gems",
    name: {
      "zh-TW": "\u52AB\u4F86\u7684\u73E0\u5BF6",
      "zh-CN": "\u52AB\u6765\u7684\u73E0\u5B9D",
      en: "Plundered Crown Jewels"
    },
    desc: {
      "zh-TW": "\u9ED1\u6F6E\u4E4B\u6E2F\u5730\u4E0B\u9ED1\u5E02\u6D41\u8F49\u7684\u7570\u570B\u5BF6\u77F3\u7BB1\uFF0C\u96D6\u4F86\u8DEF\u4E0D\u660E\u537B\u6210\u8272\u9A5A\u4EBA\uFF0C\u8F49\u624B\u66B4\u5229\u3002",
      "zh-CN": "\u9ED1\u6F6E\u4E4B\u6E2F\u5730\u4E0B\u9ED1\u5E02\u6D41\u8F6C\u7684\u5F02\u56FD\u5B9D\u77F3\u7BB1\uFF0C\u867D\u6765\u8DEF\u4E0D\u660E\u5374\u6210\u8272\u60CA\u4EBA\uFF0C\u8F6C\u624B\u66B4\u5229\u3002",
      en: "Coffers of uncut rubies and jadeite fenced through Blacktide\u2019s skull-lit bazaars for daring arbitrage."
    },
    basePrice: 168,
    originKingdom: "outlaw",
    category: "relic",
    icon: "\u{1F48E}"
  }
};
var TRADE_GOOD_LIST = Object.values(TRADE_GOODS);
function deterministicPortGoodVariance(portId, goodId) {
  let hash = 17;
  const key = `${portId}:${goodId}`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 10007;
  }
  return 0.96 + hash / 10006 * 0.12;
}
var MAX_PORT_INVEST_LEVEL = 5;
var PORT_INVEST_COSTS = [150, 300, 520, 800, 1200];
var PORT_INVEST_BUY_DISCOUNT_PER_LV = 0.04;
var PORT_INVEST_SELL_BONUS_PER_LV = 0.03;
var PORT_INVEST_DIVIDEND_PER_LV = 8;
var PORT_INVEST_REP_REWARD = 25;
var PORT_INVEST_NOTORIETY_REWARD = 15;
function getNextPortInvestCost(currentLevel) {
  const lv = Math.floor(currentLevel);
  if (!Number.isFinite(lv) || lv < 0 || lv >= MAX_PORT_INVEST_LEVEL) {
    return null;
  }
  return PORT_INVEST_COSTS[lv] ?? null;
}
function getTotalInvestLevels(investments) {
  if (!investments) return 0;
  let total = 0;
  for (const raw of Object.values(investments)) {
    const lv = Math.floor(Number(raw));
    if (Number.isFinite(lv) && lv > 0) {
      total += Math.min(MAX_PORT_INVEST_LEVEL, lv);
    }
  }
  return total;
}
function getPortBuyPrice(port2, goodId, rep = 0, investLevel = 0) {
  const good = TRADE_GOODS[goodId];
  if (!good) return 999;
  let base;
  if (port2.specialtyGoods.includes(goodId)) {
    base = good.basePrice * 0.72;
  } else if (port2.demandGoods.includes(goodId)) {
    base = good.basePrice * 1.48;
  } else {
    const variance = deterministicPortGoodVariance(port2.id, goodId);
    base = good.basePrice * variance;
  }
  const safeInvest = Math.max(0, Math.min(MAX_PORT_INVEST_LEVEL, Math.floor(investLevel)));
  const rankDiscount = getKingdomRank(rep).discountPct / 100;
  const discount = Math.min(0.5, rankDiscount + safeInvest * PORT_INVEST_BUY_DISCOUNT_PER_LV);
  return Math.max(1, Math.round(base * (1 - discount)));
}
var MARKET_EVENT_POOL = [
  {
    id: "boom_jinding_grand_fair",
    portId: "jinding",
    goodIds: ["silk_bolt", "kiln_porcelain", "ginmi_silver"],
    multiplier: 1.45,
    labelI18n: {
      "zh-TW": "\u91D1\u9F0E\u5CF6\u30FB\u842C\u5546\u5927\u96C6\uFF1A\u7D72\u74F7\u9280\u9320\u884C\u5E02\u5927\u6F32 +45%\uFF01",
      "zh-CN": "\u91D1\u9F0E\u5C9B\u30FB\u4E07\u5546\u5927\u96C6\uFF1A\u4E1D\u74F7\u94F6\u952D\u884C\u5E02\u5927\u6DA8 +45%\uFF01",
      en: "Jinding Grand Fair: Silk, Porcelain & Silver surge +45%!"
    }
  },
  {
    id: "boom_longbei_imperial_gala",
    portId: "longbei",
    goodIds: ["deep_elixir", "yukimi_wagashi", "gold_sand"],
    multiplier: 1.45,
    labelI18n: {
      "zh-TW": "\u9F8D\u5317\u57CE\u30FB\u7687\u57CE\u8336\u74F7\u76DB\u6703\uFF1A\u9AD8\u50F9\u6025\u8CFC +45%\uFF01",
      "zh-CN": "\u9F99\u5317\u57CE\u30FB\u7687\u57CE\u8336\u74F7\u76DB\u4F1A\uFF1A\u9AD8\u4EF7\u6025\u8D2D +45%\uFF01",
      en: "Longbei Imperial Gala: Elixirs, Confections & Gold Sand +45%!"
    }
  },
  {
    id: "boom_tsukikyo_sakura_market",
    portId: "tsukikyo",
    goodIds: ["silk_bolt", "merchant_brocade", "south_pearl"],
    multiplier: 1.45,
    labelI18n: {
      "zh-TW": "\u6708\u4EAC\u30FB\u6AFB\u6708\u5546\u796D\uFF1A\u7D72\u9326\u5357\u73E0\u71B1\u92B7 +45%\uFF01",
      "zh-CN": "\u6708\u4EAC\u30FB\u6A31\u6708\u5546\u796D\uFF1A\u4E1D\u9526\u5357\u73E0\u70ED\u9500 +45%\uFF01",
      en: "Tsukikyo Sakura Market: Silks, Brocade & Pearls +45%!"
    }
  },
  {
    id: "boom_chunyu_arsenal_drive",
    portId: "chunyu",
    goodIds: ["fushan_iron", "canal_rice", "hanakasumi_sake"],
    multiplier: 1.45,
    labelI18n: {
      "zh-TW": "\u6625\u96E8\u57CE\u30FB\u706B\u5668\u8ECD\u5099\u5FB5\u96C6\uFF1A\u7384\u9435\u7926\u6750\u66B4\u6F32 +45%\uFF01",
      "zh-CN": "\u6625\u96E8\u57CE\u30FB\u706B\u5668\u519B\u5907\u5F81\u96C6\uFF1A\u7384\u94C1\u77FF\u6750\u66B4\u6DA8 +45%\uFF01",
      en: "Chunyu Arsenal Drive: Black Iron, Grain & Sake +45%!"
    }
  },
  {
    id: "boom_jingbei_frontline_supply",
    portId: "jingbei",
    goodIds: ["peach_panacea", "deep_elixir", "fushan_iron"],
    multiplier: 1.45,
    labelI18n: {
      "zh-TW": "\u9756\u5317\u6E2F\u30FB\u6297\u5996\u524D\u7DDA\u6025\u9700\uFF1A\u9748\u85E5\u7384\u9435\u91CD\u91D1\u6536\u8CFC +45%\uFF01",
      "zh-CN": "\u9756\u5317\u6E2F\u30FB\u6297\u5996\u524D\u7EBF\u6025\u9700\uFF1A\u7075\u836F\u7384\u94C1\u91CD\u91D1\u6536\u8D2D +45%\uFF01",
      en: "Jingbei Frontline Supply: Panacea, Qi Powder & Iron +45%!"
    }
  },
  {
    id: "boom_qingzhou_guild_fair",
    portId: "qingzhou",
    goodIds: ["sea_salt", "hanakasumi_sake", "south_pearl"],
    multiplier: 1.45,
    labelI18n: {
      "zh-TW": "\u9752\u5DDE\u57CE\u30FB\u528D\u95A3\u5546\u9053\u958B\u5E02\uFF1A\u6D77\u9678\u5947\u8CA8\u770B\u6F32 +45%\uFF01",
      "zh-CN": "\u9752\u5DDE\u57CE\u30FB\u5251\u9601\u5546\u9053\u5F00\u5E02\uFF1A\u6D77\u9646\u5947\u8D27\u770B\u6DA8 +45%\uFF01",
      en: "Qingzhou Sword-Guild Fair: Sea Salt, Sake & Pearls +45%!"
    }
  }
];
function getPortSellPrice(port2, goodId, hasWealthAura = false, marketEvent, rep = 0, officerSellBonus = 0, investLevel = 0) {
  const good = TRADE_GOODS[goodId];
  if (!good) return 1;
  let val;
  if (port2.demandGoods.includes(goodId)) {
    val = good.basePrice * 1.55;
  } else if (port2.specialtyGoods.includes(goodId)) {
    val = good.basePrice * 0.64;
  } else if (good.originKingdom !== port2.kingdom) {
    val = good.basePrice * 1.24;
  } else {
    val = good.basePrice * 0.9;
  }
  if (hasWealthAura) {
    val *= 1.2;
  }
  if (marketEvent && marketEvent.portId === port2.id && marketEvent.goodIds.includes(goodId)) {
    val *= marketEvent.multiplier;
  }
  const bonus = getKingdomRank(rep).bonusPct / 100;
  val *= 1 + bonus;
  if (officerSellBonus > 0) {
    val *= 1 + officerSellBonus;
  }
  const safeInvest = Math.max(0, Math.min(MAX_PORT_INVEST_LEVEL, Math.floor(investLevel)));
  if (safeInvest > 0) {
    val *= 1 + safeInvest * PORT_INVEST_SELL_BONUS_PER_LV;
  }
  return Math.max(1, Math.round(val));
}
var SHIPYARD_PORT_IDS = /* @__PURE__ */ new Set([
  "jinding",
  "qingzhou",
  "tsukikyo",
  "chunyu",
  "fengbei",
  "jingbei",
  "blacktide"
]);
function portHasShipyard(portId) {
  return SHIPYARD_PORT_IDS.has(portId);
}
var PORTS = [
  // 1) 金鼎島 — 商業共和國都
  {
    id: "jinding",
    name: {
      "zh-TW": "\u91D1\u9F0E\u5CF6",
      "zh-CN": "\u91D1\u9F0E\u5C9B",
      en: "Jinding Island"
    },
    kingdom: "republic",
    kingdomName: KINGDOM_NAMES.republic,
    x: gridToWorldX(27),
    z: gridToWorldZ(23),
    radius: 68,
    harborRadius: 270,
    height: 42,
    archStyle: "republic",
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u570B\u90FD\u30FB\u5916\u5713\u5167\u65B9\u9285\u9322\u5DE8\u5CF6",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u56FD\u90FD\u30FB\u5916\u5706\u5185\u65B9\u94DC\u94B1\u5DE8\u5C9B",
      en: "Coin-shaped capital of the Merchant Republic"
    },
    specialtyGoods: ["sea_salt", "deep_elixir", "merchant_brocade"],
    demandGoods: ["silk_bolt", "kiln_porcelain", "ginmi_silver", "gold_sand"],
    buildings: [
      {
        id: "jinding_wealth_tower",
        type: "sect",
        name: {
          "zh-TW": "\u8CA1\u795E\u6A13",
          "zh-CN": "\u8D22\u795E\u697C",
          en: "Tower of the Wealth God"
        },
        sectName: {
          "zh-TW": "\u9322\u80FD\u901A\u795E\u6D3E",
          "zh-CN": "\u94B1\u80FD\u901A\u795E\u6D3E",
          en: "Coin-Transcendent Sect"
        },
        npcName: {
          "zh-TW": "\u8CC8\u4F3C\u9322",
          "zh-CN": "\u8D3E\u4F3C\u94B1",
          en: "Jia Siqian"
        },
        npcTitle: {
          "zh-TW": "\u9322\u80FD\u901A\u795E\u6D3E\u638C\u9580",
          "zh-CN": "\u94B1\u80FD\u901A\u795E\u6D3E\u638C\u95E8",
          en: "Grandmaster of the Coin-Transcendent Sect"
        },
        npcAvatar: "\u{1FA99}",
        npcColor: "#e6b43c",
        greeting: {
          "zh-TW": "\u300C\u54C8\u54C8\uFF01\u5165\u6211\u91D1\u9F0E\u65B9\u5B54\u5167\u6D77\uFF0C\u4FBF\u662F\u8CA1\u795E\u5EA7\u524D\u8CB4\u5BA2\uFF01\u4E16\u9593\u842C\u6CD5\u7686\u6709\u50F9\uFF0C\u552F\u7368\u300E\u901A\u795E\u8CA1\u6C23\u300F\u80FD\u4EE4\u56DB\u570B\u5947\u8CA8\u81EA\u4F86\uFF01\u300D",
          "zh-CN": "\u300C\u54C8\u54C8\uFF01\u5165\u6211\u91D1\u9F0E\u65B9\u5B54\u5185\u6D77\uFF0C\u4FBF\u662F\u8D22\u795E\u5EA7\u524D\u8D35\u5BA2\uFF01\u4E16\u95F4\u4E07\u6CD5\u7686\u6709\u4EF7\uFF0C\u552F\u72EC\u300E\u901A\u795E\u8D22\u6C14\u300F\u80FD\u4EE4\u56DB\u56FD\u5947\u8D27\u81EA\u6765\uFF01\u300D",
          en: '"Haha! Sail into Jinding\u2019s square inner lagoon and you stand before the God of Wealth! Every martial art has a price\u2014learn to command the Aura of Coin and the Four Kingdoms will pour silver into your hold!"'
        },
        loreNote: {
          "zh-TW": "\u91D1\u9F0E\u5CF6\u5929\u751F\u5916\u5713\u5167\u65B9\u5982\u4E00\u679A\u93AE\u6D77\u5DE8\u9322\uFF0C\u4E2D\u592E\u65B9\u5B54\u5167\u6D77\u98A8\u5E73\u6D6A\u975C\uFF0C\u8CA1\u795E\u6A13\u91D1\u9802\u71C8\u706B\u5FB9\u591C\u6620\u7167\u842C\u8258\u5546\u5E06\u3002",
          "zh-CN": "\u91D1\u9F0E\u5C9B\u5929\u751F\u5916\u5706\u5185\u65B9\u5982\u4E00\u679A\u9547\u6D77\u5DE8\u94B1\uFF0C\u4E2D\u592E\u65B9\u5B54\u5185\u6D77\u98CE\u5E73\u6D6A\u9759\uFF0C\u8D22\u795E\u697C\u91D1\u9876\u706F\u706B\u5F7B\u591C\u6620\u7167\u4E07\u8258\u5546\u5E06\u3002",
          en: "Shaped like a colossal bronze coin\u2014round outer reefs enclosing a calm square lagoon\u2014Jinding\u2019s gilded Tower of Wealth lights ten thousand merchant sails all night."
        },
        choices: [
          {
            id: "jinding_learn_wealth",
            label: {
              "zh-TW": "\u5949\u4E0A 80 \u5169\u9999\u6CB9\u9322\u6C42\u6388\u300A\u8CA1\u6C23\u901A\u795E\u300B",
              "zh-CN": "\u5949\u4E0A 80 \u4E24\u9999\u6CB9\u94B1\u6C42\u6388\u300A\u8D22\u6C14\u901A\u795E\u300B",
              en: "Offer 80 taels incense silver to learn Aura of Sovereign Wealth"
            },
            resultText: {
              "zh-TW": "\u8CC8\u4F3C\u9322\u5F48\u6307\u5C07\u4E00\u679A\u958B\u5143\u91D1\u9322\u5370\u5165\u4F60\u7F85\u76E4\uFF1A\u300C\u5584\u54C9\u8CA1\u7DE3\uFF01\u6B64\u5F8C\u4F60\u5728\u842C\u6D0B\u5404\u6E2F\u552E\u8CA8\uFF0C\u7686\u6709\u8CA1\u6C23\u52A0\u6301\uFF0C\u5229\u6F64\u518D\u6DFB\u5169\u6210\uFF01\u300D",
              "zh-CN": "\u8D3E\u4F3C\u94B1\u5F39\u6307\u5C06\u4E00\u679A\u5F00\u5143\u91D1\u94B1\u5370\u5165\u4F60\u7F57\u76D8\uFF1A\u300C\u5584\u54C9\u8D22\u7F18\uFF01\u6B64\u540E\u4F60\u5728\u4E07\u6D0B\u5404\u6E2F\u552E\u8D27\uFF0C\u7686\u6709\u8D22\u6C14\u52A0\u6301\uFF0C\u5229\u6DA6\u518D\u6DFB\u4E24\u6210\uFF01\u300D",
              en: 'Jia Siqian flicks a blessed gold coin onto your compass: "Auspicious fortune! Your trade sales across every port now command +20% profit!"'
            },
            effect: "learn_skill",
            skillId: "wealth_aura",
            costGold: 80
          },
          {
            id: "jinding_wager_market",
            label: {
              "zh-TW": "\u8207\u8607\u91D1\u73B2\u638C\u6AC3\u5C0D\u8CED\u842C\u6D0B\u884C\u60C5\uFF08\u62BC\u6CE8 40 \u5169\uFF09",
              "zh-CN": "\u4E0E\u82CF\u91D1\u73B2\u638C\u67DC\u5BF9\u8D4C\u4E07\u6D0B\u884C\u60C5\uFF08\u62BC\u6CE8 40 \u4E24\uFF09",
              en: "Wager 40 taels with Chief Steward Su Jinling on Myriad Sea futures"
            },
            resultText: {
              "zh-TW": "\u7B97\u76E4\u73E0\u97FF\u5982\u6025\u96E8\uFF01\u4F60\u770B\u6E96\u9806\u5929\u7D72\u7DA2\u8207\u6708\u4EAC\u4E01\u9280\u532F\u5DEE\uFF0C\u5728\u8CA1\u795E\u6A13\u76E4\u53E3\u5927\u7372\u5168\u52DD\uFF01",
              "zh-CN": "\u7B97\u76D8\u73E0\u54CD\u5982\u6025\u96E8\uFF01\u4F60\u770B\u51C6\u987A\u5929\u4E1D\u7EF8\u4E0E\u6708\u4EAC\u4E01\u94F6\u6C47\u5DEE\uFF0C\u5728\u8D22\u795E\u697C\u76D8\u53E3\u5927\u83B7\u5168\u80DC\uFF01",
              en: "Abacus beads clatter like rain! Calling the silk-and-silver arbitrage spread between Shuntian and Tsukikyo wins the house pot!"
            },
            effect: "wager",
            costGold: 40,
            rewardGold: 95,
            rewardRenown: 12
          },
          {
            id: "jinding_lore_routes",
            label: {
              "zh-TW": "\u8ACB\u6559\u56DB\u570B\u5546\u8DEF\u79D8\u805E",
              "zh-CN": "\u8BF7\u6559\u56DB\u56FD\u5546\u8DEF\u79D8\u95FB",
              en: "Inquire into Four Kingdoms trade routes"
            },
            resultText: {
              "zh-TW": "\u8CC8\u4F3C\u9322\u7B11\u9053\uFF1A\u300C\u91D1\u9F0E\u6D77\u9E7D\u904B\u9752\u5DDE\u3001\u9752\u5DDE\u9326\u7DDE\u8FD4\u91D1\u9F0E\uFF1B\u82E5\u81BD\u5B50\u5920\u5927\uFF0C\u5E36\u4E0A\u6708\u4EAC\u82B1\u971E\u79D8\u91C0\u95D6\u4E00\u8D9F\u9ED1\u6F6E\u6216\u6625\u96E8\uFF0C\u4E00\u8D9F\u4FBF\u62B5\u5341\u5E74\u5DE5\uFF01\u300D",
              "zh-CN": "\u8D3E\u4F3C\u94B1\u7B11\u9053\uFF1A\u300C\u91D1\u9F0E\u6D77\u76D0\u8FD0\u9752\u5DDE\u3001\u9752\u5DDE\u9526\u7F0E\u8FD4\u91D1\u9F0E\uFF1B\u82E5\u80C6\u5B50\u591F\u5927\uFF0C\u5E26\u4E0A\u6708\u4EAC\u82B1\u971E\u79D8\u917F\u95EF\u4E00\u8D9F\u9ED1\u6F6E\u6216\u6625\u96E8\uFF0C\u4E00\u8D9F\u4FBF\u62B5\u5341\u5E74\u5DE5\uFF01\u300D",
              en: 'Jia Siqian chuckles: "Carry Jinding salt east to Qingzhou and bring Shuntian silk back; or run Tsukikyo Blossom Sake south to Chunyu and Blacktide for tenfold margins!"'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      },
      {
        id: "jinding_tiangong",
        type: "sect",
        name: {
          "zh-TW": "\u5929\u5DE5\u95A3\u5206\u8235",
          "zh-CN": "\u5929\u5DE5\u9601\u5206\u8235",
          en: "Tiangong Pavilion Branch"
        },
        sectName: {
          "zh-TW": "\u5929\u5DE5\u95A3",
          "zh-CN": "\u5929\u5DE5\u9601",
          en: "Tiangong Artificer Pavilion"
        },
        npcName: {
          "zh-TW": "\u83AB\u96E2",
          "zh-CN": "\u83AB\u79BB",
          en: "Master Mo Li"
        },
        npcTitle: {
          "zh-TW": "\u5929\u5DE5\u95A3\u5927\u5320\u5E2B",
          "zh-CN": "\u5929\u5DE5\u9601\u5927\u5320\u5E08",
          en: "Grand Artificer of Tiangong Pavilion"
        },
        npcAvatar: "\u2699\uFE0F",
        npcColor: "#ff8b3d",
        greeting: {
          "zh-TW": "\u300C\u9F52\u8F2A\u54AC\u5408\u6BEB\u91D0\u4E0D\u5DEE\uFF0C\u9023\u73E0\u706B\u9283\u98A8\u96E8\u4E0D\u7184\u3002\u8239\u9577\u82E5\u60F3\u5728\u6D77\u76DC\u570D\u653B\u4E0B\u5168\u8EAB\u800C\u9000\uFF0C\u4E0D\u59A8\u898B\u8B58\u6211\u5929\u5DE5\u95A3\u7684\u6A5F\u95DC\u706B\u5668\u3002\u300D",
          "zh-CN": "\u300C\u9F7F\u8F6E\u54AC\u5408\u6BEB\u5398\u4E0D\u5DEE\uFF0C\u8FDE\u73E0\u706B\u94F3\u98CE\u96E8\u4E0D\u7184\u3002\u8239\u957F\u82E5\u60F3\u5728\u6D77\u76D7\u56F4\u653B\u4E0B\u5168\u8EAB\u800C\u9000\uFF0C\u4E0D\u59A8\u89C1\u8BC6\u6211\u5929\u5DE5\u9601\u7684\u673A\u5173\u706B\u5668\u3002\u300D",
          en: '"Clockwork gears mesh to a hair\u2019s breadth; repeating flintlocks fire even in typhoon spray. Come test Tiangong Pavilion\u2019s naval mechanisms."'
        },
        loreNote: {
          "zh-TW": "\u5929\u5DE5\u95A3\u5206\u8235\u7DCA\u9130\u91D1\u9F0E\u8239\u5862\uFF0C\u7210\u706B\u665D\u591C\u935B\u6253\u6A5F\u95DC\u8F49\u8F2A\u9283\u8207\u6C34\u5BC6\u9285\u95A5\uFF0C\u70BA\u5546\u696D\u5171\u548C\u8B77\u822A\u8266\u968A\u63D0\u4F9B\u7CBE\u826F\u6B66\u5099\u3002",
          "zh-CN": "\u5929\u5DE5\u9601\u5206\u8235\u7D27\u90BB\u91D1\u9F0E\u8239\u575E\uFF0C\u7089\u706B\u663C\u591C\u953B\u6253\u673A\u5173\u8F6C\u8F6E\u94F3\u4E0E\u6C34\u5BC6\u94DC\u9600\uFF0C\u4E3A\u5546\u4E1A\u5171\u548C\u62A4\u822A\u8230\u961F\u63D0\u4F9B\u7CBE\u826F\u6B66\u5907\u3002",
          en: "Beside Jinding\u2019s drydocks, Tiangong furnaces forge rotary volley-guns and brass hull valves for Republic escort fleets."
        },
        choices: [
          {
            id: "jinding_learn_tiangong",
            label: {
              "zh-TW": "\u5949\u4E0A 60 \u5169\u8A66\u9283\u8CBB\u7814\u7FD2\u300A\u5929\u5DE5\u9023\u73E0\u9283\u300B",
              "zh-CN": "\u5949\u4E0A 60 \u4E24\u8BD5\u94F3\u8D39\u7814\u4E60\u300A\u5929\u5DE5\u8FDE\u73E0\u94F3\u300B",
              en: "Pay 60 taels ordnance fee to learn Tiangong Repeating Volley"
            },
            resultText: {
              "zh-TW": "\u83AB\u96E2\u89AA\u624B\u70BA\u4F60\u8239\u824F\u52A0\u88DD\u4E94\u9023\u6A5F\u7C27\u9283\u67B6\uFF1A\u300C\u6263\u52D5\u7384\u6A5F\uFF0C\u4E94\u767C\u7A7F\u7532\u925B\u5F48\u77AC\u606F\u9F4A\u767C\uFF01\u300D",
              "zh-CN": "\u83AB\u79BB\u4EB2\u624B\u4E3A\u4F60\u8239\u824F\u52A0\u88C5\u4E94\u8FDE\u673A\u7C27\u94F3\u67B6\uFF1A\u300C\u6263\u52A8\u7384\u673A\uFF0C\u4E94\u53D1\u7A7F\u7532\u94C5\u5F39\u77AC\u606F\u9F50\u53D1\uFF01\u300D",
              en: 'Master Mo Li mounts a five-barrel spring-driven swivel rack on your bow: "Pull the trip-lever to unleash five armor-piercing rounds!"'
            },
            effect: "learn_skill",
            skillId: "tiangong_volley",
            costGold: 60
          },
          {
            id: "jinding_lore_shipcraft",
            label: {
              "zh-TW": "\u52D8\u9A57\u91D1\u9F0E\u8239\u5862\u5716\u8B5C",
              "zh-CN": "\u52D8\u9A8C\u91D1\u9F0E\u8239\u575E\u56FE\u8C31",
              en: "Study Tiangong naval blueprints"
            },
            resultText: {
              "zh-TW": "\u83AB\u96E2\u5C55\u958B\u7F8A\u76AE\u6D77\u5716\uFF1A\u300C\u55AE\u6845\u4E09\u89D2\u5E06\u6436\u98A8\u6700\u5FEB\uFF0C\u798F\u8239\u8CA8\u8C50\u70AE\u7A69\uFF0C\u82E5\u8981\u5317\u4E0A\u9756\u5317\u6297\u64CA\u4E03\u5C3E\u5996\u8266\uFF0C\u975E\u63DB\u4E0A\u91DC\u5C71\u7384\u9435\u6253\u9020\u7684\u9435\u6BBC\u8239\u4E0D\u53EF\u3002\u300D",
              "zh-CN": "\u83AB\u79BB\u5C55\u5F00\u7F8A\u76AE\u6D77\u56FE\uFF1A\u300C\u5355\u6845\u4E09\u89D2\u5E06\u62A2\u98CE\u6700\u5FEB\uFF0C\u798F\u8239\u8D27\u4E30\u70AE\u7A33\uFF0C\u82E5\u8981\u5317\u4E0A\u9756\u5317\u6297\u51FB\u4E03\u5C3E\u5996\u8230\uFF0C\u975E\u6362\u4E0A\u91DC\u5C71\u7384\u94C1\u6253\u9020\u7684\u94C1\u58F3\u8239\u4E0D\u53EF\u3002\u300D",
              en: 'Mo Li unrolls vellum schematics: "Lateen Sloops outrun any gale, War Junks haul rich cargo, and Fushan-armored Ironclads stand firm against northern demon ships."'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      },
      {
        id: "jinding_market",
        type: "market",
        name: {
          "zh-TW": "\u91D1\u9F0E\u842C\u5546\u7E3D\u68E7",
          "zh-CN": "\u91D1\u9F0E\u4E07\u5546\u603B\u6808",
          en: "Jinding Grand Counting House"
        },
        npcName: {
          "zh-TW": "\u8607\u91D1\u73B2",
          "zh-CN": "\u82CF\u91D1\u73B2",
          en: "Su Jinling"
        },
        npcTitle: {
          "zh-TW": "\u9322\u80FD\u901A\u795E\u6D3E\u5927\u638C\u6AC3",
          "zh-CN": "\u94B1\u80FD\u901A\u795E\u6D3E\u5927\u638C\u67DC",
          en: "Chief Counting-House Steward"
        },
        npcAvatar: "\u2696\uFE0F",
        npcColor: "#d99b26",
        greeting: {
          "zh-TW": "\u300C\u8239\u9577\u4F86\u5F97\u6B63\u597D\uFF01\u4ECA\u65E5\u9752\u5DDE\u9326\u7DDE\u8207\u9280\u898B\u5C71\u9280\u9320\u5728\u91D1\u9F0E\u96D9\u96D9\u770B\u6F32\uFF0C\u7E3D\u68E7\u9280\u7968\u96A8\u5230\u96A8\u514C\uFF0C\u7AE5\u53DF\u7121\u6B3A\u3002\u300D",
          "zh-CN": "\u300C\u8239\u957F\u6765\u5F97\u6B63\u597D\uFF01\u4ECA\u65E5\u9752\u5DDE\u9526\u7F0E\u4E0E\u94F6\u89C1\u5C71\u94F6\u952D\u5728\u91D1\u9F0E\u53CC\u53CC\u770B\u6DA8\uFF0C\u603B\u6808\u94F6\u7968\u968F\u5230\u968F\u5151\uFF0C\u7AE5\u53DF\u65E0\u6B3A\u3002\u300D",
          en: '"Timely arrival, Captain! Shuntian silks and Ginmi silver ingots are trading at a premium today\u2014our counting house settles every tael on the spot."'
        },
        loreNote: {
          "zh-TW": "\u842C\u5546\u7E3D\u68E7\u61F8\u639B\u56DB\u570B\u5373\u6642\u724C\u50F9\u6728\u724C\uFF0C\u638C\u6AC3\u8607\u91D1\u73B2\u904E\u76EE\u4E0D\u5FD8\uFF0C\u4E00\u96D9\u91D1\u7B97\u76E4\u638C\u7BA1\u534A\u7247\u842C\u6D0B\u7684\u9280\u5169\u7D50\u7B97\u3002",
          "zh-CN": "\u4E07\u5546\u603B\u6808\u60AC\u6302\u56DB\u56FD\u5373\u65F6\u724C\u4EF7\u6728\u724C\uFF0C\u638C\u67DC\u82CF\u91D1\u73B2\u8FC7\u76EE\u4E0D\u5FD8\uFF0C\u4E00\u53CC\u91D1\u7B97\u76D8\u638C\u7BA1\u534A\u7247\u4E07\u6D0B\u7684\u94F6\u4E24\u7ED3\u7B97\u3002",
          en: "Wooden price boards clack continually as Su Jinling\u2019s golden abacus clears bullion bills from across all four realms."
        },
        choices: [
          {
            id: "jinding_market_intel",
            label: {
              "zh-TW": "\u5354\u52A9\u6838\u5C0D\u56DB\u570B\u8239\u8CA8\u8259\u55AE\uFF08\u9818\u53D6\u7D05\u5229\uFF09",
              "zh-CN": "\u534F\u52A9\u6838\u5BF9\u56DB\u56FD\u8239\u8D27\u8231\u5355\uFF08\u9886\u53D6\u7EA2\u5229\uFF09",
              en: "Audit Four-Kingdoms cargo manifests for a brokerage dividend"
            },
            resultText: {
              "zh-TW": "\u8607\u91D1\u73B2\u9837\u9996\u5FAE\u7B11\uFF1A\u300C\u8239\u9577\u773C\u529B\u7CBE\u6E96\uFF0C\u66FF\u7E3D\u68E7\u7701\u4E0B\u4E00\u7B46\u532F\u514C\u640D\u8017\uFF0C\u9019 35 \u5169\u8336\u8CC7\u8ACB\u6536\u597D\uFF01\u300D",
              "zh-CN": "\u82CF\u91D1\u73B2\u9894\u9996\u5FAE\u7B11\uFF1A\u300C\u8239\u957F\u773C\u529B\u7CBE\u51C6\uFF0C\u66FF\u603B\u6808\u7701\u4E0B\u4E00\u7B14\u6C47\u5151\u635F\u8017\uFF0C\u8FD9 35 \u4E24\u8336\u8D44\u8BF7\u6536\u597D\uFF01\u300D",
              en: 'Su Jinling nods approvingly: "Sharp eyes, Captain! Take these 35 taels as your brokerage share."'
            },
            effect: "intel_gold",
            rewardGold: 35,
            rewardRenown: 6
          },
          {
            id: "jinding_market_lore",
            label: {
              "zh-TW": "\u6253\u807D\u5916\u6D77\u6C89\u8239\u6D6E\u9280\u898F\u77E9",
              "zh-CN": "\u6253\u542C\u5916\u6D77\u6C89\u8239\u6D6E\u94F6\u89C4\u77E9",
              en: "Ask about unbanked sea-salvage rules"
            },
            resultText: {
              "zh-TW": "\u8607\u91D1\u73B2\u63D0\u9192\u9053\uFF1A\u300C\u5916\u6D77\u6488\u8D77\u7684\u300E\u6D77\u6488\u6D6E\u9280\u300F\u653E\u5728\u7532\u677F\u4E0A\u53EF\u4E0D\u4FDD\u96AA\uFF0C\u4E00\u65E6\u6C89\u6C92\u4FBF\u6703\u6563\u843D\u6D77\u9762\uFF1B\u552F\u6709\u99DB\u5165\u5B89\u5168\u6E2F\u57DF\uFF0C\u65B9\u80FD\u81EA\u52D5\u5B58\u5165\u9322\u838A\u5EAB\u9280\uFF01\u300D",
              "zh-CN": "\u82CF\u91D1\u73B2\u63D0\u9192\u9053\uFF1A\u300C\u5916\u6D77\u635E\u8D77\u7684\u300E\u6D77\u635E\u6D6E\u94F6\u300F\u653E\u5728\u7532\u677F\u4E0A\u53EF\u4E0D\u4FDD\u9669\uFF0C\u4E00\u65E6\u6C89\u6CA1\u4FBF\u4F1A\u6563\u843D\u6D77\u9762\uFF1B\u552F\u6709\u9A76\u5165\u5B89\u5168\u6E2F\u57DF\uFF0C\u65B9\u80FD\u81EA\u52A8\u5B58\u5165\u94B1\u5E84\u5E93\u94F6\uFF01\u300D",
              en: 'Su Jinling warns: "Unbanked salvage silver carried at sea spills back into the waves if you sink\u2014sail inside any Safe Harbor ring to bank it permanently into your Treasury!"'
            },
            effect: "lore",
            rewardRenown: 4
          }
        ]
      },
      {
        id: "jinding_shipyard",
        type: "shipyard",
        name: {
          "zh-TW": "\u91D1\u9F0E\u9020\u8239\u7E3D\u5EE0",
          "zh-CN": "\u91D1\u9F0E\u9020\u8239\u603B\u5382",
          en: "Jinding Central Shipyard"
        },
        npcName: {
          "zh-TW": "\u9B6F\u5927\u9318",
          "zh-CN": "\u9C81\u5927\u9524",
          en: "Master Lu Dachui"
        },
        npcTitle: {
          "zh-TW": "\u9996\u5E2D\u9020\u8239\u5E2B",
          "zh-CN": "\u9996\u5E2D\u9020\u8239\u5E08",
          en: "Chief Shipwright of Jinding"
        },
        npcAvatar: "\u2693",
        npcColor: "#5ba4cf",
        greeting: {
          "zh-TW": "\u300C\u9F8D\u9AA8\u8981\u9078\u767E\u5E74\u9435\u6A1F\uFF0C\u6850\u6CB9\u9EBB\u7D72\u5F97\u637B\u6EFF\u4E09\u904D\uFF01\u60F3\u63DB\u5927\u8239\u9084\u662F\u5305\u9435\u52A0\u7832\uFF0C\u5118\u7BA1\u5207\u53BB\u300E\u9020\u8239\u8207\u6539\u88DD\u300F\u8239\u5862\u6311\uFF01\u300D",
          "zh-CN": "\u300C\u9F99\u9AA8\u8981\u9009\u767E\u5E74\u94C1\u6A1F\uFF0C\u6850\u6CB9\u9EBB\u4E1D\u5F97\u637B\u6EE1\u4E09\u904D\uFF01\u60F3\u6362\u5927\u8239\u8FD8\u662F\u5305\u94C1\u52A0\u70AE\uFF0C\u5C3D\u7BA1\u5207\u53BB\u300E\u9020\u8239\u4E0E\u6539\u88C5\u300F\u8239\u575E\u6311\uFF01\u300D",
          en: '"Hundred-year iron-camphor keels caulked thrice in tung oil! Visit the Shipyard & Refit tab whenever you\u2019re ready for heavier timber and cannons!"'
        },
        loreNote: {
          "zh-TW": "\u91D1\u9F0E\u9020\u8239\u7E3D\u5EE0\u5750\u64C1\u65B9\u5B54\u5167\u6D77\u6DF1\u6C34\u4E7E\u5862\uFF0C\u53EF\u540C\u6642\u8D77\u9020\u798F\u8239\u8207\u6539\u88DD\u4E94\u7D1A\u8239\u9AD4\u5305\u9435\u3002",
          "zh-CN": "\u91D1\u9F0E\u9020\u8239\u603B\u5382\u5750\u62E5\u65B9\u5B54\u5185\u6D77\u6DF1\u6C34\u5E72\u575E\uFF0C\u53EF\u540C\u65F6\u8D77\u9020\u798F\u8239\u4E0E\u6539\u88C5\u4E94\u7EA7\u8239\u4F53\u5305\u94C1\u3002",
          en: "Deep drydocks along the inner coin-lagoon outfit everything from swift sloops to nine-mast treasure flagships."
        },
        choices: [
          {
            id: "jinding_shipyard_lore",
            label: {
              "zh-TW": "\u8ACB\u6559\u8239\u8266\u6539\u88DD\u8A23\u7AC5",
              "zh-CN": "\u8BF7\u6559\u8239\u8230\u6539\u88C5\u8BC0\u7A8D",
              en: "Ask for ship refitting advice"
            },
            resultText: {
              "zh-TW": "\u9B6F\u5927\u9318\u62CD\u8457\u9F8D\u9AA8\u9053\uFF1A\u300C\u8239\u9AD4\u5305\u9435\u3001\u706B\u7832\u935B\u9020\u3001\u98A8\u5E06\u7D22\u5177\u4E09\u9805\u6539\u88DD\u662F\u8DDF\u8457\u8239\u9577\u8D70\u7684\u2014\u2014\u5C31\u7B97\u65E5\u5F8C\u63DB\u4E58\u4E5D\u6845\u5BF6\u8239\uFF0C\u5F37\u5316\u7B49\u7D1A\u4E5F\u4E00\u5206\u4E0D\u6E1B\uFF01\u300D",
              "zh-CN": "\u9C81\u5927\u9524\u62CD\u7740\u9F99\u9AA8\u9053\uFF1A\u300C\u8239\u4F53\u5305\u94C1\u3001\u706B\u70AE\u953B\u9020\u3001\u98CE\u5E06\u7D22\u5177\u4E09\u9879\u6539\u88C5\u662F\u8DDF\u7740\u8239\u957F\u8D70\u7684\u2014\u2014\u5C31\u7B97\u65E5\u540E\u6362\u4E58\u4E5D\u6845\u5B9D\u8239\uFF0C\u5F3A\u5316\u7B49\u7EA7\u4E5F\u4E00\u5206\u4E0D\u51CF\uFF01\u300D",
              en: 'Lu Dachui slaps a massive keel: "Your Hull Plating, Heavy Broadsides, and Storm Rigging upgrades carry over permanently whenever you purchase a larger vessel!"'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      }
    ]
  },
  // 2) 青州城 — 順天王朝南洋大港
  {
    id: "qingzhou",
    name: {
      "zh-TW": "\u9752\u5DDE\u57CE",
      "zh-CN": "\u9752\u5DDE\u57CE",
      en: "Qingzhou City"
    },
    kingdom: "shuntian",
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(45),
    z: gridToWorldZ(31),
    radius: 72,
    harborRadius: 270,
    height: 46,
    archStyle: "shuntian",
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u5357\u6D0B\u5927\u6E2F\u30FB\u6F15\u904B\u8207\u8700\u5C71\u528D\u4FEE\u91CD\u93AE",
      "zh-CN": "\u987A\u5929\u738B\u671D\u5357\u6D0B\u5927\u6E2F\u30FB\u6F15\u8FD0\u4E0E\u8700\u5C71\u5251\u4FEE\u91CD\u9547",
      en: "Grand southern port of the Shuntian Dynasty & Mount Shu sword-bastion"
    },
    specialtyGoods: ["canal_rice", "silk_bolt", "kiln_porcelain"],
    demandGoods: ["sea_salt", "hanakasumi_sake", "south_pearl", "peach_panacea"],
    buildings: [
      {
        id: "qingzhou_shushan",
        type: "sect",
        name: {
          "zh-TW": "\u8700\u5C71\u6D3E\u99D0\u6D77\u528D\u5EEC",
          "zh-CN": "\u8700\u5C71\u6D3E\u9A7B\u6D77\u5251\u5E90",
          en: "Mount Shu Seaward Sword Hermitage"
        },
        sectName: {
          "zh-TW": "\u8700\u5C71\u6D3E",
          "zh-CN": "\u8700\u5C71\u6D3E",
          en: "Mount Shu Sword Sect"
        },
        npcName: {
          "zh-TW": "\u674E\u6B63\u96F7\uFF08\u5055\u5927\u5F1F\u5B50\u6C88\u6E05\u98A8\uFF09",
          "zh-CN": "\u674E\u6B63\u96F7\uFF08\u5055\u5927\u5F1F\u5B50\u6C88\u6E05\u98CE\uFF09",
          en: "Sect Master Li Zhenglei & Shen Qingfeng"
        },
        npcTitle: {
          "zh-TW": "\u8700\u5C71\u6D3E\u638C\u9580",
          "zh-CN": "\u8700\u5C71\u6D3E\u638C\u95E8",
          en: "Grandmaster of the Mount Shu Sword Sect"
        },
        npcAvatar: "\u26A1",
        npcColor: "#58d5ff",
        greeting: {
          "zh-TW": "\u300C\u6C6A\u6D0B\u842C\u91CC\u4EA6\u662F\u7149\u5FC3\u528D\u5834\uFF01\u8001\u592B\u674E\u6B63\u96F7\u7387\u5F1F\u5B50\u6C88\u6E05\u98A8\u99D0\u5B88\u6771\u6D77\uFF0C\u6B63\u70BA\u622A\u65B7\u5996\u6C23\u5357\u4FB5\uFF0C\u95A3\u4E0B\u53EF\u9858\u7FD2\u4E00\u5F0F\u5FA1\u528D\u5F15\u96F7\u4E4B\u8853\uFF1F\u300D",
          "zh-CN": "\u300C\u6C6A\u6D0B\u4E07\u91CC\u4EA6\u662F\u70BC\u5FC3\u5251\u573A\uFF01\u8001\u592B\u674E\u6B63\u96F7\u7387\u5F1F\u5B50\u6C88\u6E05\u98CE\u9A7B\u5B88\u4E1C\u6D77\uFF0C\u6B63\u4E3A\u622A\u65AD\u5996\u6C14\u5357\u4FB5\uFF0C\u9601\u4E0B\u53EF\u613F\u4E60\u4E00\u5F0F\u5FA1\u5251\u5F15\u96F7\u4E4B\u672F\uFF1F\u300D",
          en: '"Ten thousand leagues of ocean are a proving ground for the sword-heart! Shen Qingfeng and I guard the eastern coast against encroaching fiends\u2014will you Temper the Sword-Thunder Mantra?"'
        },
        loreNote: {
          "zh-TW": "\u9752\u5DDE\u671B\u6D77\u5D16\u4E0A\u7684\u98DB\u7C37\u528D\u5EEC\u63D2\u6EFF\u53E4\u528D\uFF0C\u6BCF\u9022\u96F7\u96E8\u4FBF\u8207\u5357\u65B9\u79D8\u5883\u300C\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09\u300D\u9059\u76F8\u5171\u9CF4\u3002",
          "zh-CN": "\u9752\u5DDE\u671B\u6D77\u5D16\u4E0A\u7684\u98DE\u6A90\u5251\u5E90\u63D2\u6EE1\u53E4\u5251\uFF0C\u6BCF\u9022\u96F7\u96E8\u4FBF\u4E0E\u5357\u65B9\u79D8\u5883\u300C\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09\u300D\u9065\u76F8\u5171\u9E23\u3002",
          en: "Ancient blades ring along Qingzhou\u2019s cliffside hermitage, resonating across the waves with distant Sword-Tide Isle during lightning storms."
        },
        choices: [
          {
            id: "qingzhou_learn_shushan",
            label: {
              "zh-TW": "\u5949\u4E0A 120 \u5169\u9444\u528D\u8CC7\u6C42\u6388\u300A\u8700\u5C71\u5FA1\u528D\u96F7\u8A23\u300B",
              "zh-CN": "\u5949\u4E0A 120 \u4E24\u94F8\u5251\u8D44\u6C42\u6388\u300A\u8700\u5C71\u5FA1\u5251\u96F7\u8BC0\u300B",
              en: "Offer 120 taels sword-forging tribute to learn Shushan Sword-Thunder Mantra"
            },
            resultText: {
              "zh-TW": "\u674E\u6B63\u96F7\u4E26\u6307\u5982\u528D\uFF0C\u4E00\u9053\u7D2B\u96FB\u528D\u7B26\u6C92\u5165\u4F60\u4E3B\u6845\uFF1A\u300C\u96F7\u96A8\u528D\u8D70\uFF0C\u6B63\u6C23\u7834\u90AA\uFF01\u9047\u6D77\u76DC\u5996\u8266\u4F46\u6191\u6B64\u8A23\u5F15\u5929\u96F7\u8A85\u4E4B\uFF01\u300D",
              "zh-CN": "\u674E\u6B63\u96F7\u5E76\u6307\u5982\u5251\uFF0C\u4E00\u9053\u7D2B\u7535\u5251\u7B26\u6CA1\u5165\u4F60\u4E3B\u6845\uFF1A\u300C\u96F7\u968F\u5251\u8D70\uFF0C\u6B63\u6C14\u7834\u90AA\uFF01\u9047\u6D77\u76D7\u5996\u8230\u4F46\u51ED\u6B64\u8BC0\u5F15\u5929\u96F7\u8BDB\u4E4B\uFF01\u300D",
              en: 'Li Zhenglei inscribes a crackling sword-talisman into your mainmast: "Where the blade points, heaven\u2019s thunder falls!"'
            },
            effect: "learn_skill",
            skillId: "shushan_thunder",
            costGold: 120
          },
          {
            id: "qingzhou_lore_jianchao",
            label: {
              "zh-TW": "\u5411\u6C88\u6E05\u98A8\u8A62\u554F\u5357\u65B9\u300C\u528D\u6F6E\u5CF6\u300D\u50B3\u8AAA",
              "zh-CN": "\u5411\u6C88\u6E05\u98CE\u8BE2\u95EE\u5357\u65B9\u300C\u5251\u6F6E\u5C9B\u300D\u4F20\u8BF4",
              en: "Ask Shen Qingfeng about the legend of Sword-Tide Isle"
            },
            resultText: {
              "zh-TW": "\u6C88\u6E05\u98A8\u62B1\u528D\u6307\u5411\u6771\u5357\uFF1A\u300C\u9752\u5DDE\u5F80\u5357\u504F\u897F\u6D77\u57DF\u6709\u4E00\u5EA7\u5B64\u7D55\u300E\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09\u300F\uFF0C\u5CF6\u4E0A\u77F3\u9699\u63D2\u6EFF\u524D\u671D\u528D\u4FEE\u907A\u5175\uFF0C\u6F6E\u6C50\u6E67\u5165\u6642\u767E\u528D\u9F4A\u9CF4\uFF01\u300D",
              "zh-CN": "\u6C88\u6E05\u98CE\u62B1\u5251\u6307\u5411\u4E1C\u5357\uFF1A\u300C\u9752\u5DDE\u5F80\u5357\u504F\u897F\u6D77\u57DF\u6709\u4E00\u5EA7\u5B64\u7EDD\u300E\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09\u300F\uFF0C\u5C9B\u4E0A\u77F3\u9699\u63D2\u6EE1\u524D\u671D\u5251\u4FEE\u9057\u5175\uFF0C\u6F6E\u6C50\u6D8C\u5165\u65F6\u767E\u5251\u9F50\u9E23\uFF01\u300D",
              en: 'Shen Qingfeng salutes south-southwest: "In the southern waters lies Sword-Tide Isle (Osprey Islet), where ancient blades wedged in sea-cliffs sing whenever storm swells crash!"'
            },
            effect: "lore",
            rewardRenown: 6
          }
        ]
      },
      {
        id: "qingzhou_market",
        type: "market",
        name: {
          "zh-TW": "\u9806\u5929\u5E02\u8236\u53F8\u7259\u884C",
          "zh-CN": "\u987A\u5929\u5E02\u8236\u53F8\u7259\u884C",
          en: "Shuntian Maritime Trade Bureau"
        },
        npcName: {
          "zh-TW": "\u5468\u5949\u5E38",
          "zh-CN": "\u5468\u5949\u5E38",
          en: "Commissioner Zhou Fengchang"
        },
        npcTitle: {
          "zh-TW": "\u5E02\u8236\u53F8\u63D0\u8209",
          "zh-CN": "\u5E02\u8236\u53F8\u63D0\u4E3E",
          en: "Imperial Superintendent of Maritime Trade"
        },
        npcAvatar: "\u{1F3FA}",
        npcColor: "#d65a47",
        greeting: {
          "zh-TW": "\u300C\u5949\u9806\u5929\u8056\u8AED\uFF0C\u51E1\u6301\u52D8\u5408\u5165\u6E2F\u756A\u5546\uFF0C\u7CBE\u88FD\u6D77\u9E7D\u3001\u5357\u6D77\u73CD\u73E0\u8207\u82B1\u971E\u79D8\u91C0\u4E00\u5F8B\u5B98\u50F9\u512A\u6536\uFF01\u672C\u6E2F\u6F15\u7C73\u3001\u9326\u7DDE\u8207\u53E4\u7AAF\u74F7\u74F6\u8CA8\u6E90\u5145\u8DB3\uFF01\u300D",
          "zh-CN": "\u300C\u5949\u987A\u5929\u5723\u8C15\uFF0C\u51E1\u6301\u52D8\u5408\u5165\u6E2F\u756A\u5546\uFF0C\u7CBE\u5236\u6D77\u76D0\u3001\u5357\u6D77\u73CD\u73E0\u4E0E\u82B1\u971E\u79D8\u917F\u4E00\u5F8B\u5B98\u4EF7\u4F18\u6536\uFF01\u672C\u6E2F\u6F15\u7C73\u3001\u9526\u7F0E\u4E0E\u53E4\u7A91\u74F7\u74F6\u8D27\u6E90\u5145\u8DB3\uFF01\u300D",
          en: '"By Imperial decree: licensed captains bringing Refined Sea Salt, South-Sea Pearls, or Blossom Sake receive top bureau rates, while our Silk and Porcelain warehouses stand open!"'
        },
        loreNote: {
          "zh-TW": "\u9752\u5DDE\u5E02\u8236\u53F8\u7D05\u7246\u7409\u7483\u74E6\u6C23\u6D3E\u975E\u51E1\uFF0C\u5927\u904B\u6CB3\u6F15\u8239\u8207\u9060\u6D0B\u798F\u8239\u5728\u6B64\u665D\u591C\u8F49\u904B\u7D72\u74F7\u767E\u7269\u3002",
          "zh-CN": "\u9752\u5DDE\u5E02\u8236\u53F8\u7EA2\u5899\u7409\u7483\u74E6\u6C14\u6D3E\u975E\u51E1\uFF0C\u5927\u8FD0\u6CB3\u6F15\u8239\u4E0E\u8FDC\u6D0B\u798F\u8239\u5728\u6B64\u663C\u591C\u8F6C\u8FD0\u4E1D\u74F7\u767E\u7269\u3002",
          en: "Beneath glazed imperial eaves, Grand Canal grain barges transfer silk bolts and celadon crates onto ocean-going junks."
        },
        choices: [
          {
            id: "qingzhou_intel",
            label: {
              "zh-TW": "\u5448\u5831\u5916\u6D0B\u822A\u9053\u6C34\u6587\uFF08\u9818\u53D6\u5E02\u8236\u53F8\u8CDE\u9280\uFF09",
              "zh-CN": "\u5448\u62A5\u5916\u6D0B\u822A\u9053\u6C34\u6587\uFF08\u9886\u53D6\u5E02\u8236\u53F8\u8D4F\u94F6\uFF09",
              en: "Submit sea-lane hydrography logs for an Imperial stipend"
            },
            resultText: {
              "zh-TW": "\u5468\u5949\u5E38\u84CB\u4E0B\u5E02\u8236\u53F8\u6731\u5370\uFF1A\u300C\u6C34\u6587\u8A73\u5BE6\uFF0C\u6709\u52A9\u6F15\u8239\u907F\u958B\u6771\u6E26\u6697\u6D41\uFF0C\u8CDE\u5B98\u9280 40 \u5169\uFF01\u300D",
              "zh-CN": "\u5468\u5949\u5E38\u76D6\u4E0B\u5E02\u8236\u53F8\u6731\u5370\uFF1A\u300C\u6C34\u6587\u8BE6\u5B9E\uFF0C\u6709\u52A9\u6F15\u8239\u907F\u5F00\u4E1C\u6DA1\u6697\u6D41\uFF0C\u8D4F\u5B98\u94F6 40 \u4E24\uFF01\u300D",
              en: 'Commissioner Zhou stamps your logbook in vermilion ink: "Accurate soundings around the eastern whirlpools\u201440 taels from the Bureau!"'
            },
            effect: "intel_gold",
            rewardGold: 40,
            rewardRenown: 8
          },
          {
            id: "qingzhou_market_lore",
            label: {
              "zh-TW": "\u67E5\u95B1\u9806\u5929\u671D\u8CA2\u8207\u5546\u8CBF\u540D\u9304",
              "zh-CN": "\u67E5\u9605\u987A\u5929\u671D\u8D21\u4E0E\u5546\u8D38\u540D\u5F55",
              en: "Inspect Shuntian export registers"
            },
            resultText: {
              "zh-TW": "\u540D\u9304\u8A18\u8F09\uFF1A\u300C\u9752\u5DDE\u53E4\u7AAF\u74F7\u74F6\u8207\u9326\u7DDE\u904B\u92B7\u91D1\u9F0E\u5CF6\u8207\u6708\u4EAC\u7372\u5229\u6700\u8C50\uFF1B\u6F15\u7C73\u904B\u5F80\u6625\u96E8\u57CE\u6216\u5317\u4E0A\u9756\u5317\u8ECD\u524D\u4EA6\u6975\u6436\u624B\u3002\u300D",
              "zh-CN": "\u540D\u5F55\u8BB0\u8F7D\uFF1A\u300C\u9752\u5DDE\u53E4\u7A91\u74F7\u74F6\u4E0E\u9526\u7F0E\u8FD0\u9500\u91D1\u9F0E\u5C9B\u4E0E\u6708\u4EAC\u83B7\u5229\u6700\u4E30\uFF1B\u6F15\u7C73\u8FD0\u5F80\u6625\u96E8\u57CE\u6216\u5317\u4E0A\u9756\u5317\u519B\u524D\u4EA6\u6781\u62A2\u624B\u3002\u300D",
              en: 'The ledger notes: "Qingzhou Porcelain and Silk fetch peak prices at Jinding and Tsukikyo, while Canal Rice feeds Chunyu and Jingbei Fortress."'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      },
      {
        id: "qingzhou_shipyard",
        type: "shipyard",
        name: {
          "zh-TW": "\u9752\u5DDE\u5B98\u71DF\u8239\u5EE0",
          "zh-CN": "\u9752\u5DDE\u5B98\u8425\u8239\u5382",
          en: "Qingzhou Imperial Dockyard"
        },
        npcName: {
          "zh-TW": "\u912D\u6D77\u5716",
          "zh-CN": "\u90D1\u6D77\u56FE",
          en: "Superintendent Zheng Haitou"
        },
        npcTitle: {
          "zh-TW": "\u5BF6\u8239\u7763\u9020\u5B98",
          "zh-CN": "\u5B9D\u8239\u7763\u9020\u5B98",
          en: "Imperial Treasure-Fleet Shipwright"
        },
        npcAvatar: "\u26F5",
        npcColor: "#c98a3c",
        greeting: {
          "zh-TW": "\u300C\u6211\u5927\u9806\u5929\u798F\u8239\u8207\u4E5D\u6845\u5BF6\u8239\u7686\u51FA\u65BC\u9752\u5DDE\u9F8D\u6C5F\u8239\u5862\uFF01\u6C34\u5BC6\u9694\u8259\u5373\u4FBF\u4E2D\u7832\u4EA6\u4E0D\u6C89\u6C92\uFF0C\u8239\u9577\u4F55\u4E0D\u63DB\u4E58\u5927\u8266\u63DA\u5A01\u842C\u6D0B\uFF1F\u300D",
          "zh-CN": "\u300C\u6211\u5927\u987A\u5929\u798F\u8239\u4E0E\u4E5D\u6845\u5B9D\u8239\u7686\u51FA\u4E8E\u9752\u5DDE\u9F99\u6C5F\u8239\u575E\uFF01\u6C34\u5BC6\u9694\u8231\u5373\u4FBF\u4E2D\u70AE\u4EA6\u4E0D\u6C89\u6CA1\uFF0C\u8239\u957F\u4F55\u4E0D\u6362\u4E58\u5927\u8230\u626C\u5A01\u4E07\u6D0B\uFF1F\u300D",
          en: '"Shuntian War Junks and Nine-Mast Treasure Ships take shape right here! Watertight bulkheads keep them afloat through fierce broadsides."'
        },
        loreNote: {
          "zh-TW": "\u9752\u5DDE\u5B98\u71DF\u8239\u5EE0\u5DE8\u6728\u5982\u6797\uFF0C\u6614\u5E74\u4E0B\u897F\u6D0B\u7684\u4E5D\u6845\u5BF6\u8239\u5716\u7D19\u4ECD\u73CD\u85CF\u65BC\u7763\u9020\u5802\u4E2D\u3002",
          "zh-CN": "\u9752\u5DDE\u5B98\u8425\u8239\u5382\u5DE8\u6728\u5982\u6797\uFF0C\u6614\u5E74\u4E0B\u897F\u6D0B\u7684\u4E5D\u6845\u5B9D\u8239\u56FE\u7EB8\u4ECD\u73CD\u85CF\u4E8E\u7763\u9020\u5802\u4E2D\u3002",
          en: "Forests of teak masts rise over imperial slipways where nine-mast treasure flagships are framed."
        },
        choices: [
          {
            id: "qingzhou_shipyard_lore",
            label: {
              "zh-TW": "\u89C0\u6469\u300A\u798F\u8239\u8207\u4E5D\u6845\u5BF6\u8239\u71DF\u9020\u6CD5\u5F0F\u300B",
              "zh-CN": "\u89C2\u6469\u300A\u798F\u8239\u4E0E\u4E5D\u6845\u5B9D\u8239\u8425\u9020\u6CD5\u5F0F\u300B",
              en: "Examine the Treatise on War Junks & Nine-Mast Treasure Ships"
            },
            resultText: {
              "zh-TW": "\u912D\u6D77\u5716\u6307\u9EDE\u5716\u5377\uFF1A\u300C\u798F\u8239\u8F09\u8CA8\u4E09\u5341\u7BB1\u3001\u5169\u8237\u516B\u9580\u91CD\u7832\uFF1B\u81F3\u65BC\u4E5D\u6845\u5BF6\u8239\uFF0C\u56DB\u5341\u4E94\u7BB1\u5DE8\u8259\u914D\u5341\u4E8C\u9580\u795E\u5A01\u5927\u5C07\u8ECD\u7832\uFF0C\u4E43\u842C\u6D0B\u7121\u5195\u4E4B\u738B\uFF01\u300D",
              "zh-CN": "\u90D1\u6D77\u56FE\u6307\u70B9\u56FE\u5377\uFF1A\u300C\u798F\u8239\u8F7D\u8D27\u4E09\u5341\u7BB1\u3001\u4E24\u8237\u516B\u95E8\u91CD\u70AE\uFF1B\u81F3\u4E8E\u4E5D\u6845\u5B9D\u8239\uFF0C\u56DB\u5341\u4E94\u7BB1\u5DE8\u8231\u914D\u5341\u4E8C\u95E8\u795E\u5A01\u5927\u5C06\u519B\u70AE\uFF0C\u4E43\u4E07\u6D0B\u65E0\u5195\u4E4B\u738B\uFF01\u300D",
              en: 'Zheng Haitou traces the scroll: "A War Junk hauls 30 crates with 4 guns per side; the Nine-Mast Treasure Ship carries 45 crates and 6 heavy cannons per broadside!"'
            },
            effect: "lore",
            rewardRenown: 6
          }
        ]
      }
    ]
  },
  // 3) 龍北城 — 順天北境重鎮
  {
    id: "longbei",
    name: {
      "zh-TW": "\u9F8D\u5317\u57CE",
      "zh-CN": "\u9F99\u5317\u57CE",
      en: "Longbei City"
    },
    kingdom: "shuntian",
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(41),
    z: gridToWorldZ(12),
    radius: 72,
    harborRadius: 270,
    height: 48,
    archStyle: "shuntian",
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u9806\u5929\u5317\u5883\u91CD\u93AE\u30FB\u6587\u8056\u66F8\u9662\u8207\u7384\u9435\u51B6\u9444\u4E4B\u90FD",
      "zh-CN": "\u987A\u5929\u5317\u5883\u91CD\u9547\u30FB\u6587\u5723\u4E66\u9662\u4E0E\u7384\u94C1\u51B6\u94F8\u4E4B\u90FD",
      en: "Northern Shuntian citadel of the Sage-Academy & Fushan black-iron foundries"
    },
    specialtyGoods: ["fushan_iron", "kiln_porcelain"],
    demandGoods: ["deep_elixir", "yukimi_wagashi", "gold_sand", "demon_core_good"],
    buildings: [
      {
        id: "longbei_academy",
        type: "sect",
        name: {
          "zh-TW": "\u6587\u8056\u66F8\u9662\u89C0\u6D77\u6A13",
          "zh-CN": "\u6587\u5723\u4E66\u9662\u89C2\u6D77\u697C",
          en: "Sage-Academy Sea-Gazing Pavilion"
        },
        sectName: {
          "zh-TW": "\u6587\u8056\u66F8\u9662",
          "zh-CN": "\u6587\u5723\u4E66\u9662",
          en: "Sage-Academy of Letters"
        },
        npcName: {
          "zh-TW": "\u8607\u554F\u9053\uFF08\u5055\u9996\u5EA7\u7D00\u7C4C\uFF09",
          "zh-CN": "\u82CF\u95EE\u9053\uFF08\u5055\u9996\u5EA7\u7EAA\u7B79\uFF09",
          en: "Dean Su Wendao & Strategist Ji Chou"
        },
        npcTitle: {
          "zh-TW": "\u6587\u8056\u66F8\u9662\u5C71\u9577",
          "zh-CN": "\u6587\u5723\u4E66\u9662\u5C71\u957F",
          en: "Chancellor of the Sage-Academy"
        },
        npcAvatar: "\u{1F4DC}",
        npcColor: "#6bf0b8",
        greeting: {
          "zh-TW": "\u300C\u8B80\u8056\u8CE2\u66F8\uFF0C\u4EA6\u63A8\u5947\u9580\u661F\u8C61\uFF01\u5317\u6E9F\u98A8\u6025\u6D6A\u60E1\uFF0C\u8001\u592B\u8207\u7D00\u7C4C\u63A8\u6F14\u516B\u9580\u9041\u7532\uFF0C\u53EF\u52A9\u7FA9\u58EB\u501F\u516B\u65B9\u9806\u98A8\u7834\u6D6A\u5343\u91CC\uFF01\u300D",
          "zh-CN": "\u300C\u8BFB\u5723\u8D24\u4E66\uFF0C\u4EA6\u63A8\u5947\u95E8\u661F\u8C61\uFF01\u5317\u6E9F\u98CE\u6025\u6D6A\u6076\uFF0C\u8001\u592B\u4E0E\u7EAA\u7B79\u63A8\u6F14\u516B\u95E8\u9041\u7532\uFF0C\u53EF\u52A9\u4E49\u58EB\u501F\u516B\u65B9\u987A\u98CE\u7834\u6D6A\u5343\u91CC\uFF01\u300D",
          en: '"We read the Classics and chart the celestial Eight Gates alike! Strategist Ji Chou and I have refined Qimen wind-arrays to carry righteous captains across headwinds!"'
        },
        loreNote: {
          "zh-TW": "\u6587\u8056\u66F8\u9662\u4F9D\u9F8D\u5317\u5371\u5D16\u800C\u5EFA\uFF0C\u6717\u6717\u66F8\u8072\u8207\u91DC\u5C71\u51B6\u9435\u9318\u97F3\u4EA4\u7E54\uFF0C\u66F8\u9662\u5F1F\u5B50\u4EA6\u5E38\u96A8\u8239\u5317\u4E0A\u9756\u5317\u53C3\u8D0A\u8ECD\u6A5F\u3002",
          "zh-CN": "\u6587\u5723\u4E66\u9662\u4F9D\u9F99\u5317\u5371\u5D16\u800C\u5EFA\uFF0C\u6717\u6717\u4E66\u58F0\u4E0E\u91DC\u5C71\u51B6\u94C1\u9524\u97F3\u4EA4\u7EC7\uFF0C\u4E66\u9662\u5F1F\u5B50\u4EA6\u5E38\u968F\u8239\u5317\u4E0A\u9756\u5317\u53C2\u8D5E\u519B\u673A\u3002",
          en: "Perched above Longbei\u2019s iron-forges, Academy scholars calculate wind ephemerides and dispatch tacticians to Jingbei Fortress."
        },
        choices: [
          {
            id: "longbei_learn_qimen",
            label: {
              "zh-TW": "\u5949\u4E0A 110 \u5169\u675F\u8129\u7814\u7FD2\u300A\u5947\u9580\u501F\u98A8\u9663\u300B",
              "zh-CN": "\u5949\u4E0A 110 \u4E24\u675F\u8129\u7814\u4E60\u300A\u5947\u95E8\u501F\u98CE\u9635\u300B",
              en: "Present 110 taels tuition to study Qimen Borrowed-Gale Array"
            },
            resultText: {
              "zh-TW": "\u8607\u554F\u9053\u6388\u4F60\u4E00\u5377\u300A\u5947\u9580\u98A8\u5019\u5716\u300B\uFF0C\u7D00\u7C4C\u66FF\u4F60\u6821\u6E96\u516B\u9580\u65B9\u4F4D\uFF1A\u300C\u9663\u8D77\u4E4B\u6642\uFF0C\u9006\u98A8\u4EA6\u5316\u5927\u9806\u98A8\uFF01\u300D",
              "zh-CN": "\u82CF\u95EE\u9053\u6388\u4F60\u4E00\u5377\u300A\u5947\u95E8\u98CE\u5019\u56FE\u300B\uFF0C\u7EAA\u7B79\u66FF\u4F60\u6821\u51C6\u516B\u95E8\u65B9\u4F4D\uFF1A\u300C\u9635\u8D77\u4E4B\u65F6\uFF0C\u9006\u98CE\u4EA6\u5316\u5927\u987A\u98CE\uFF01\u300D",
              en: 'Su Wendao bestows the Qimen Wind-Chart while Ji Chou aligns your compass: "Invoke the array and even a dead headwind turns into a surging gale!"'
            },
            effect: "learn_skill",
            skillId: "qimen_wind",
            costGold: 110
          },
          {
            id: "longbei_lore_qimen",
            label: {
              "zh-TW": "\u5411\u7D00\u7C4C\u8ACB\u6559\u842C\u6D0B\u98A8\u5411\u8207\u65B7\u9B42\u6C34\u9053",
              "zh-CN": "\u5411\u7EAA\u7B79\u8BF7\u6559\u4E07\u6D0B\u98CE\u5411\u4E0E\u65AD\u9B42\u6C34\u9053",
              en: "Consult Ji Chou on Myriad Sea winds and Soul-Severing Whirlpools"
            },
            resultText: {
              "zh-TW": "\u7D00\u7C4C\u7FBD\u6247\u8F15\u9EDE\u6D77\u5716\uFF1A\u300C\u9F8D\u5317\u8207\u9756\u5317\u4E4B\u9593\u6A6B\u4E99\u300E\u65B7\u9B42\u6C34\u9053\u30FB\u5317\u6F29\u300F\uFF0C\u6F29\u6E26\u5438\u529B\u6975\u5F37\uFF1B\u5165\u6F29\u524D\u52D9\u5FC5\u62C9\u6EFF\u98A8\u5E06\u6216\u958B\u5947\u9580\u501F\u98A8\u812B\u8EAB\uFF01\u300D",
              "zh-CN": "\u7EAA\u7B79\u7FBD\u6247\u8F7B\u70B9\u6D77\u56FE\uFF1A\u300C\u9F99\u5317\u4E0E\u9756\u5317\u4E4B\u95F4\u6A2A\u4E98\u300E\u65AD\u9B42\u6C34\u9053\u30FB\u5317\u6F29\u300F\uFF0C\u6F29\u6DA1\u5438\u529B\u6781\u5F3A\uFF1B\u5165\u6F29\u524D\u52A1\u5FC5\u62C9\u6EE1\u98CE\u5E06\u6216\u5F00\u5947\u95E8\u501F\u98CE\u8131\u8EAB\uFF01\u300D",
              en: 'Ji Chou taps his feather fan on the chart: "Between Longbei and Jingbei churns the Northern Soul-Severing Whirlpool\u2014keep full sails or Qimen winds ready to break free!"'
            },
            effect: "lore",
            rewardRenown: 7
          }
        ]
      },
      {
        id: "longbei_tiandao",
        type: "hall",
        name: {
          "zh-TW": "\u5929\u9053\u76DF\u5317\u5802",
          "zh-CN": "\u5929\u9053\u76DF\u5317\u5802",
          en: "Tiandao Alliance Northern Hall"
        },
        npcName: {
          "zh-TW": "\u6C88\u4E5D\u723A",
          "zh-CN": "\u6C88\u4E5D\u7237",
          en: "Master Shen Jiuye"
        },
        npcTitle: {
          "zh-TW": "\u5929\u9053\u76DF\u7E3D\u74E2\u628A\u5B50",
          "zh-CN": "\u5929\u9053\u76DF\u603B\u74E2\u628A\u5B50",
          en: "Grand Chieftain of the Tiandao Alliance"
        },
        npcAvatar: "\u{1F409}",
        npcColor: "#c94b3b",
        greeting: {
          "zh-TW": "\u300C\u5317\u5883\u78BC\u982D\u7684\u91DC\u5C71\u7384\u9435\u5168\u6B78\u54B1\u5929\u9053\u76DF\u62BC\u904B\uFF01\u8239\u9577\u82E5\u6709\u81BD\u8272\uFF0C\u966A\u4E5D\u723A\u8CED\u4E00\u628A\u5317\u6E9F\u7384\u9435\u8239\u671F\u5982\u4F55\uFF1F\u300D",
          "zh-CN": "\u300C\u5317\u5883\u7801\u5934\u7684\u91DC\u5C71\u7384\u94C1\u5168\u5F52\u54B1\u5929\u9053\u76DF\u62BC\u8FD0\uFF01\u8239\u957F\u82E5\u6709\u80C6\u8272\uFF0C\u966A\u4E5D\u7237\u8D4C\u4E00\u628A\u5317\u6E9F\u7384\u94C1\u8239\u671F\u5982\u4F55\uFF1F\u300D",
          en: '"Every Fushan black-iron ingot on these northern docks moves under Tiandao banners! Got the nerve to wager on the northern convoy run with Ninth Master Shen?"'
        },
        loreNote: {
          "zh-TW": "\u5929\u9053\u76DF\u8C6A\u4FE0\u96F2\u96C6\u9F8D\u5317\u78BC\u982D\uFF0C\u65E2\u8B77\u9001\u7384\u9435\u99B3\u63F4\u9756\u5317\u6E2F\uFF0C\u4EA6\u9AD8\u50F9\u6536\u8CFC\u5BD2\u5317\u5996\u6838\u8207\u91D1\u9F0E\u6D77\u5E95\u88DC\u6C23\u6563\u3002",
          "zh-CN": "\u5929\u9053\u76DF\u8C6A\u4FA0\u4E91\u96C6\u9F99\u5317\u7801\u5934\uFF0C\u65E2\u62A4\u9001\u7384\u94C1\u9A70\u63F4\u9756\u5317\u6E2F\uFF0C\u4EA6\u9AD8\u4EF7\u6536\u8D2D\u5BD2\u5317\u5996\u6838\u4E0E\u91D1\u9F0E\u6D77\u5E95\u8865\u6C14\u6563\u3002",
          en: "Tiandao brotherhood blades guard iron convoys bound for Jingbei while paying top silver for Demon Cores and Deep-Sea Qi Powder."
        },
        choices: [
          {
            id: "longbei_wager",
            label: {
              "zh-TW": "\u8207\u6C88\u4E5D\u723A\u5C0D\u8CED\u5317\u6E9F\u9435\u8239\u62BC\u93E2\u76E4\uFF08\u62BC\u6CE8 60 \u5169\uFF09",
              "zh-CN": "\u4E0E\u6C88\u4E5D\u7237\u5BF9\u8D4C\u5317\u6E9F\u94C1\u8239\u62BC\u9556\u76D8\uFF08\u62BC\u6CE8 60 \u4E24\uFF09",
              en: "Wager 60 taels with Shen Jiuye on the northern iron-convoy stakes"
            },
            resultText: {
              "zh-TW": "\u6C88\u4E5D\u723A\u62CD\u6848\u5927\u7B11\uFF1A\u300C\u597D\u81BD\u8B58\uFF01\u982D\u8239\u6E96\u6642\u885D\u7834\u98A8\u96EA\u62B5\u6E2F\uFF0C\u9019 135 \u5169\u7D05\u5229\u6B78\u8239\u9577\u4E86\uFF01\u300D",
              "zh-CN": "\u6C88\u4E5D\u7237\u62CD\u6848\u5927\u7B11\uFF1A\u300C\u597D\u80C6\u8BC6\uFF01\u5934\u8239\u51C6\u65F6\u51B2\u7834\u98CE\u96EA\u62B5\u6E2F\uFF0C\u8FD9 135 \u4E24\u7EA2\u5229\u5F52\u8239\u957F\u4E86\uFF01\u300D",
              en: 'Shen Jiuye roars with laughter: "Bold call! The lead iron-barge broke through the squall right on schedule\u2014135 taels are yours!"'
            },
            effect: "wager",
            costGold: 60,
            rewardGold: 135,
            rewardRenown: 18
          },
          {
            id: "longbei_intel_lore",
            label: {
              "zh-TW": "\u6253\u807D\u5317\u6E9F\u5996\u8266\u52D5\u5411",
              "zh-CN": "\u6253\u542C\u5317\u6E9F\u5996\u8230\u52A8\u5411",
              en: "Gather intelligence on Northern Demon Fleet patrols"
            },
            resultText: {
              "zh-TW": "\u6C88\u4E5D\u723A\u58D3\u4F4E\u55D3\u97F3\uFF1A\u300C\u4E03\u5C3E\u5996\u72D0\u9EBE\u4E0B\u7684\u300E\u7384\u72D0\u300F\u9435\u7532\u5996\u8266\u8207\u300E\u9B3C\u54ED\u300F\u9AA8\u8239\u5E38\u5728\u9756\u5317\u6771\u5357\u5DE1\u5F0B\uFF0C\u64CA\u6C89\u5B83\u5011\u5FC5\u6389\u5BD2\u5317\u5996\u6838\uFF01\u300D",
              "zh-CN": "\u6C88\u4E5D\u7237\u538B\u4F4E\u55D3\u97F3\uFF1A\u300C\u4E03\u5C3E\u5996\u72D0\u9EBE\u4E0B\u7684\u300E\u7384\u72D0\u300F\u94C1\u7532\u5996\u8230\u4E0E\u300E\u9B3C\u54ED\u300F\u9AA8\u8239\u5E38\u5728\u9756\u5317\u4E1C\u5357\u5DE1\u5F0B\uFF0C\u51FB\u6C89\u5B83\u4EEC\u5FC5\u6389\u5BD2\u5317\u5996\u6838\uFF01\u300D",
              en: 'Shen Jiuye lowers his voice: "The Seven-Tailed Demon Fox\u2019s warships Xuanhu and Guiku prowl the freezing waters south of Jingbei\u2014sink them to claim Northern Demon Cores!"'
            },
            effect: "lore",
            rewardRenown: 7
          }
        ]
      }
    ]
  },
  // 4) 月京 — 月出帝國雙新月王都
  {
    id: "tsukikyo",
    name: {
      "zh-TW": "\u6708\u4EAC",
      "zh-CN": "\u6708\u4EAC",
      en: "Tsukikyo"
    },
    kingdom: "moonrise",
    kingdomName: KINGDOM_NAMES.moonrise,
    x: gridToWorldX(5),
    z: gridToWorldZ(8),
    radius: 72,
    harborRadius: 270,
    height: 50,
    archStyle: "moonrise",
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u96D9\u65B0\u6708\u738B\u90FD\u30FB\u6AFB\u5439\u96EA\u8207\u62D4\u5200\u6D41\u8056\u5730",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u53CC\u65B0\u6708\u738B\u90FD\u30FB\u6A31\u5439\u96EA\u4E0E\u62D4\u5200\u6D41\u5723\u5730",
      en: "Twin-crescent capital of the Moonrise Empire, land of sakura & iai masters"
    },
    specialtyGoods: ["hanakasumi_sake", "yukimi_wagashi", "ginmi_silver"],
    demandGoods: ["silk_bolt", "merchant_brocade", "fushan_iron", "south_pearl"],
    buildings: [
      {
        id: "tsukikyo_kagemoon",
        type: "sect",
        name: {
          "zh-TW": "\u5F71\u6708\u6D3E\u672C\u9663\u9053\u5834",
          "zh-CN": "\u5F71\u6708\u6D3E\u672C\u9635\u9053\u573A",
          en: "Kagemoon Grand Dojo"
        },
        sectName: {
          "zh-TW": "\u5F71\u6708\u6D3E",
          "zh-CN": "\u5F71\u6708\u6D3E",
          en: "Shadow-Moon Iai School"
        },
        npcName: {
          "zh-TW": "\u6A58\u9053\u5B50\uFF08\u5055\u5C11\u4E3B\u6708\u59EC\uFF09",
          "zh-CN": "\u6A58\u9053\u5B50\uFF08\u5055\u5C11\u4E3B\u6708\u59EC\uFF09",
          en: "Lady Tachibana Michiko & Tsukihime"
        },
        npcTitle: {
          "zh-TW": "\u5F71\u6708\u6D3E\u5B97\u5BB6",
          "zh-CN": "\u5F71\u6708\u6D3E\u5B97\u5BB6",
          en: "Grandmistress of the Shadow-Moon School"
        },
        npcAvatar: "\u{1F319}",
        npcColor: "#c58cff",
        greeting: {
          "zh-TW": "\u300C\u6708\u6620\u5BD2\u6F6E\uFF0C\u5200\u51FA\u7121\u5F71\u3002\u7570\u90A6\u7684\u8239\u9577\uFF0C\u82E5\u80FD\u9818\u609F\u6F6E\u6C50\u547C\u5438\u4E4B\u6A5F\uFF0C\u6211\u5F71\u6708\u6D3E\u62D4\u5200\u8853\u4EA6\u53EF\u65AC\u958B\u6ED4\u5929\u5DE8\u6D6A\u3002\u300D",
          "zh-CN": "\u300C\u6708\u6620\u5BD2\u6F6E\uFF0C\u5200\u51FA\u65E0\u5F71\u3002\u5F02\u90A6\u7684\u8239\u957F\uFF0C\u82E5\u80FD\u9886\u609F\u6F6E\u6C50\u547C\u5438\u4E4B\u673A\uFF0C\u6211\u5F71\u6708\u6D3E\u62D4\u5200\u672F\u4EA6\u53EF\u65A9\u5F00\u6ED4\u5929\u5DE8\u6D6A\u3002\u300D",
          en: '"Moonlight upon cold tide; a blade drawn casts no shadow. Master the rhythm of the surf, Captain, and Shadow-Moon iai can cleave ocean swells in two."'
        },
        loreNote: {
          "zh-TW": "\u9053\u5834\u5EAD\u9662\u516B\u91CD\u6AFB\u98C4\u843D\u5982\u96EA\uFF0C\u5B97\u5BB6\u6A58\u9053\u5B50\u8207\u5C11\u4E3B\u6708\u59EC\u5E38\u65BC\u65B0\u6708\u7063\u7901\u77F3\u4E0A\u8FCE\u6D6A\u7DF4\u5200\u3002",
          "zh-CN": "\u9053\u573A\u5EAD\u9662\u516B\u91CD\u6A31\u98D8\u843D\u5982\u96EA\uFF0C\u5B97\u5BB6\u6A58\u9053\u5B50\u4E0E\u5C11\u4E3B\u6708\u59EC\u5E38\u4E8E\u65B0\u6708\u6E7E\u7901\u77F3\u4E0A\u8FCE\u6D6A\u7EC3\u5200\u3002",
          en: "Cherry blossoms drift across black-lacquered eaves where Michiko and Tsukihime practice wave-severing draws above Twin-Crescent Bay."
        },
        choices: [
          {
            id: "tsukikyo_learn_kagemoon",
            label: {
              "zh-TW": "\u5949\u4E0A 130 \u5169\u5949\u7D0D\u9280\u4FEE\u7FD2\u300A\u5F71\u6708\u62D4\u5200\u65AC\u6D6A\u300B",
              "zh-CN": "\u5949\u4E0A 130 \u4E24\u5949\u7EB3\u94F6\u4FEE\u4E60\u300A\u5F71\u6708\u62D4\u5200\u65A9\u6D6A\u300B",
              en: "Offer 130 taels dojo tribute to master Kagemoon Wave-Severing Draw"
            },
            resultText: {
              "zh-TW": "\u6A58\u9053\u5B50\u62D4\u5200\u4E00\u9583\uFF0C\u65B0\u6708\u5200\u6C23\u63A0\u904E\u6D77\u9762\u4E09\u4E08\u800C\u4E0D\u9A5A\u843D\u6AFB\uFF1A\u300C\u8A18\u4F4F\u9019\u4E00\u77AC\u7684\u6536\u9798\uFF0C\u8DB3\u4EE5\u65B7\u6575\u8239\u5E06\u7D22\uFF01\u300D",
              "zh-CN": "\u6A58\u9053\u5B50\u62D4\u5200\u4E00\u95EA\uFF0C\u65B0\u6708\u5200\u6C14\u63A0\u8FC7\u6D77\u9762\u4E09\u4E08\u800C\u4E0D\u60CA\u843D\u6A31\uFF1A\u300C\u8BB0\u4F4F\u8FD9\u4E00\u77AC\u7684\u6536\u9798\uFF0C\u8DB3\u4EE5\u65AD\u654C\u8239\u5E06\u7D22\uFF01\u300D",
              en: 'Michiko\u2019s blade flashes like a silver crescent across the bay without disturbing a falling petal: "Remember this draw\u2014it severs enemy rigging and hull alike!"'
            },
            effect: "learn_skill",
            skillId: "kagemoon_slash",
            costGold: 130
          },
          {
            id: "tsukikyo_lore_kaga",
            label: {
              "zh-TW": "\u5411\u6708\u59EC\u8A62\u554F\u5F71\u6708\u6D3E\u8207\u706B\u8CC0\u6D3E\u4E4B\u722D",
              "zh-CN": "\u5411\u6708\u59EC\u8BE2\u95EE\u5F71\u6708\u6D3E\u4E0E\u706B\u8D3A\u6D3E\u4E4B\u4E89",
              en: "Ask Tsukihime about the rivalry with the Kaga Fire-Blade Clan"
            },
            resultText: {
              "zh-TW": "\u6708\u59EC\u6309\u4F4F\u5200\u67C4\u8F15\u8072\u9053\uFF1A\u300C\u706B\u8CC0\u6D3E\u9996\u9818\u9B3C\u71FC\u4E38\u5D07\u5C1A\u70C8\u7130\u9738\u5200\uFF0C\u5C62\u6B21\u60F3\u596A\u53D6\u9280\u898B\u5C71\u822A\u6B0A\uFF1B\u5E78\u6709\u9806\u5929\u91DC\u5C71\u7384\u9435\u935B\u5200\uFF0C\u6211\u5F71\u6708\u6D3E\u7D55\u4E0D\u9000\u8B93\u3002\u300D",
              "zh-CN": "\u6708\u59EC\u6309\u4F4F\u5200\u67C4\u8F7B\u58F0\u9053\uFF1A\u300C\u706B\u8D3A\u6D3E\u9996\u9886\u9B3C\u70EC\u4E38\u5D07\u5C1A\u70C8\u7130\u9738\u5200\uFF0C\u5C61\u6B21\u60F3\u593A\u53D6\u94F6\u89C1\u5C71\u822A\u6743\uFF1B\u5E78\u6709\u987A\u5929\u91DC\u5C71\u7384\u94C1\u953B\u5200\uFF0C\u6211\u5F71\u6708\u6D3E\u7EDD\u4E0D\u9000\u8BA9\u3002\u300D",
              en: 'Tsukihime rests her hand on her katana hilt: "Kijinmaru of the Kaga Clan covets our Ginmi silver routes with his flame-blades, so we prize Fushan Black Iron from Longbei all the more."'
            },
            effect: "lore",
            rewardRenown: 7
          }
        ]
      },
      {
        id: "tsukikyo_ishin",
        type: "tavern",
        name: {
          "zh-TW": "\u7DAD\u65B0\u5200\u76DF\u6FF1\u753A\u8336\u5C4B",
          "zh-CN": "\u7EF4\u65B0\u5200\u76DF\u6EE8\u753A\u8336\u5C4B",
          en: "Ishin Blade-League Harbor Teahouse"
        },
        npcName: {
          "zh-TW": "\u6751\u4E0A\u9F8D\u99AC",
          "zh-CN": "\u6751\u4E0A\u9F99\u9A6C",
          en: "Murakami Ryoma"
        },
        npcTitle: {
          "zh-TW": "\u7DAD\u65B0\u5200\u76DF\u76DF\u4E3B",
          "zh-CN": "\u7EF4\u65B0\u5200\u76DF\u76DF\u4E3B",
          en: "Leader of the Ishin Maritime Blade-League"
        },
        npcAvatar: "\u{1F376}",
        npcColor: "#e86f88",
        greeting: {
          "zh-TW": "\u300C\u54C8\u54C8\u54C8\uFF01\u9396\u570B\u8C48\u80FD\u6210\u5927\u4E8B\uFF1F\u6708\u51FA\u7537\u5152\u7576\u4E58\u5927\u8239\u95D6\u842C\u6D0B\uFF01\u4F86\u4E7E\u4E00\u676F\u82B1\u971E\u79D8\u91C0\uFF0C\u804A\u804A\u56DB\u570B\u6D77\u8CBF\u5927\u8A08\uFF01\u300D",
          "zh-CN": "\u300C\u54C8\u54C8\u54C8\uFF01\u9501\u56FD\u5C82\u80FD\u6210\u5927\u4E8B\uFF1F\u6708\u51FA\u7537\u513F\u5F53\u4E58\u5927\u8239\u95EF\u4E07\u6D0B\uFF01\u6765\u5E72\u4E00\u676F\u82B1\u971E\u79D8\u917F\uFF0C\u804A\u804A\u56DB\u56FD\u6D77\u8D38\u5927\u8BA1\uFF01\u300D",
          en: '"Hahaha! Isolation shrinks the spirit\u2014true warriors sail the wide Myriad Sea! Share a cup of Hanakasumi Sake and let\u2019s talk global trade!"'
        },
        loreNote: {
          "zh-TW": "\u6731\u7D05\u9CE5\u5C45\u7554\u7684\u6FF1\u753A\u8336\u5C4B\u805A\u96C6\u4E86\u7DAD\u65B0\u5FD7\u58EB\u8207\u5916\u6D0B\u8239\u9577\uFF0C\u82B1\u971E\u79D8\u91C0\u9152\u9999\u98C4\u6EFF\u96D9\u65B0\u6708\u7063\u3002",
          "zh-CN": "\u6731\u7EA2\u9E1F\u5C45\u7554\u7684\u6EE8\u753A\u8336\u5C4B\u805A\u96C6\u4E86\u7EF4\u65B0\u5FD7\u58EB\u4E0E\u5916\u6D0B\u8239\u957F\uFF0C\u82B1\u971E\u79D8\u917F\u9152\u9999\u98D8\u6EE1\u53CC\u65B0\u6708\u6E7E\u3002",
          en: "Beside vermilion harbor torii, reformist swordsmen and foreign captains toast over warm flasks of Blossom Sake."
        },
        choices: [
          {
            id: "tsukikyo_intel_gold",
            label: {
              "zh-TW": "\u8207\u6751\u4E0A\u9F8D\u99AC\u4EA4\u63DB\u5916\u6D0B\u6D77\u5716\uFF08\u7372\u7DAD\u65B0\u8CC7\u52A9\uFF09",
              "zh-CN": "\u4E0E\u6751\u4E0A\u9F99\u9A6C\u4EA4\u6362\u5916\u6D0B\u6D77\u56FE\uFF08\u83B7\u7EF4\u65B0\u8D44\u52A9\uFF09",
              en: "Exchange foreign sea-charts with Murakami Ryoma for league sponsorship"
            },
            resultText: {
              "zh-TW": "\u6751\u4E0A\u9F8D\u99AC\u723D\u5FEB\u62CB\u51FA\u4E00\u888B\u4E01\u9280\uFF1A\u300C\u75DB\u5FEB\uFF01\u9019\u4EFD\u6D77\u5716\u6B63\u662F\u7DAD\u65B0\u6C34\u8ECD\u6240\u9700\uFF0C45 \u5169\u9280\u5B50\u62FF\u53BB\u6DFB\u9152\u8CB7\u8CA8\uFF01\u300D",
              "zh-CN": "\u6751\u4E0A\u9F99\u9A6C\u723D\u5FEB\u629B\u51FA\u4E00\u888B\u4E01\u94F6\uFF1A\u300C\u75DB\u5FEB\uFF01\u8FD9\u4EFD\u6D77\u56FE\u6B63\u662F\u7EF4\u65B0\u6C34\u519B\u6240\u9700\uFF0C45 \u4E24\u94F6\u5B50\u62FF\u53BB\u6DFB\u9152\u4E70\u8D27\uFF01\u300D",
              en: 'Murakami Ryoma tosses over a pouch of Ginmi silver: "Magnificent charts! Take 45 taels for your voyage!"'
            },
            effect: "intel_gold",
            rewardGold: 45,
            rewardRenown: 10
          },
          {
            id: "tsukikyo_ishin_lore",
            label: {
              "zh-TW": "\u63A2\u8A62\u9280\u898B\u5C71\u9280\u9320\u8207\u82B1\u971E\u79D8\u91C0\u92B7\u8DEF",
              "zh-CN": "\u63A2\u8BE2\u94F6\u89C1\u5C71\u94F6\u952D\u4E0E\u82B1\u971E\u79D8\u917F\u9500\u8DEF",
              en: "Ask where Ginmi Silver and Blossom Sake sell highest"
            },
            resultText: {
              "zh-TW": "\u6751\u4E0A\u9F8D\u99AC\u7B11\u9053\uFF1A\u300C\u9280\u898B\u5C71\u9280\u9320\u904B\u53BB\u91D1\u9F0E\u5CF6\u6216\u9ED1\u6F6E\u4E4B\u6E2F\u90FD\u662F\u6436\u624B\u786C\u8CA8\uFF1B\u82B1\u971E\u79D8\u91C0\u5728\u9752\u5DDE\u3001\u6625\u96E8\u57CE\u66F4\u662F\u5343\u91D1\u96E3\u6C42\uFF01\u300D",
              "zh-CN": "\u6751\u4E0A\u9F99\u9A6C\u7B11\u9053\uFF1A\u300C\u94F6\u89C1\u5C71\u94F6\u952D\u8FD0\u53BB\u91D1\u9F0E\u5C9B\u6216\u9ED1\u6F6E\u4E4B\u6E2F\u90FD\u662F\u62A2\u624B\u786C\u8D27\uFF1B\u82B1\u971E\u79D8\u917F\u5728\u9752\u5DDE\u3001\u6625\u96E8\u57CE\u66F4\u662F\u5343\u91D1\u96BE\u6C42\uFF01\u300D",
              en: 'Ryoma grins: "Ginmi Silver commands premium exchange at Jinding and Blacktide, while Hanakasumi Sake sells out instantly in Qingzhou and Chunyu!"'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      },
      {
        id: "tsukikyo_shipyard",
        type: "shipyard",
        name: {
          "zh-TW": "\u6708\u4EAC\u57CE\u5916\u8FF4\u8239\u5862",
          "zh-CN": "\u6708\u4EAC\u57CE\u5916\u56DE\u8239\u575E",
          en: "Tsukikyo Kaisen Drydock"
        },
        npcName: {
          "zh-TW": "\u4E5D\u9B3C\u5609\u9686",
          "zh-CN": "\u4E5D\u9B3C\u5609\u9686",
          en: "Kuki Yoshitaka"
        },
        npcTitle: {
          "zh-TW": "\u6C34\u8ECD\u8239\u5949\u884C",
          "zh-CN": "\u6C34\u519B\u8239\u5949\u884C",
          en: "Imperial Naval Magistrate"
        },
        npcAvatar: "\u26E9\uFE0F",
        npcColor: "#b85d43",
        greeting: {
          "zh-TW": "\u300C\u6708\u51FA\u6C34\u8ECD\u6614\u6709\u9435\u7532\u5927\u5B89\u5B85\u8239\u4E4B\u6CD5\uFF0C\u4ECA\u878D\u5929\u5DE5\u8207\u9806\u5929\u8239\u85DD\uFF0C\u95A3\u4E0B\u82E5\u6B32\u6574\u4FEE\u6230\u8266\uFF0C\u672C\u5949\u884C\u5168\u529B\u8944\u52A9\uFF01\u300D",
          "zh-CN": "\u300C\u6708\u51FA\u6C34\u519B\u6614\u6709\u94C1\u7532\u5927\u5B89\u5B85\u8239\u4E4B\u6CD5\uFF0C\u4ECA\u878D\u5929\u5DE5\u4E0E\u987A\u5929\u8239\u827A\uFF0C\u9601\u4E0B\u82E5\u6B32\u6574\u4FEE\u6218\u8230\uFF0C\u672C\u5949\u884C\u5168\u529B\u8944\u52A9\uFF01\u300D",
          en: '"Moonrise iron-plated Atakebune craft meets Republic and Shuntian engineering in our slips\u2014refit your flagship at leisure!"'
        },
        loreNote: {
          "zh-TW": "\u96D9\u65B0\u6708\u7063\u6DF1\u8655\u7684\u6C34\u8ECD\u8239\u5862\u61F8\u639B\u4E5D\u66DC\u7D0B\u5E55\u5E54\uFF0C\u6A9C\u6728\u6E05\u9999\u8207\u9435\u7827\u8072\u4E0D\u7D55\u65BC\u8033\u3002",
          "zh-CN": "\u53CC\u65B0\u6708\u6E7E\u6DF1\u5904\u7684\u6C34\u519B\u8239\u575E\u60AC\u6302\u4E5D\u66DC\u7EB9\u5E55\u5E54\uFF0C\u6867\u6728\u6E05\u9999\u4E0E\u94C1\u7827\u58F0\u4E0D\u7EDD\u4E8E\u8033\u3002",
          en: "Fragrant hinoki cypress timbers and naval crests line the sheltered crescent drydocks."
        },
        choices: [
          {
            id: "tsukikyo_shipyard_lore",
            label: {
              "zh-TW": "\u8ACB\u6559\u897F\u5317\u6D0B\u6D41\u8207\u8FF4\u8239\u64CD\u5E06\u8853",
              "zh-CN": "\u8BF7\u6559\u897F\u5317\u6D0B\u6D41\u4E0E\u56DE\u8239\u64CD\u5E06\u672F",
              en: "Discuss northwest currents and naval gunnery"
            },
            resultText: {
              "zh-TW": "\u4E5D\u9B3C\u5609\u9686\u8085\u7136\u9053\uFF1A\u300C\u51FA\u6708\u4EAC\u5F80\u6771\u4FBF\u662F\u9756\u5317\u82E6\u5BD2\u6D77\u57DF\uFF0C\u5F80\u6771\u5357\u5247\u9700\u63D0\u9632\u5F71\u9322\u5CF6\u8FF7\u9727\u8207\u9ED1\u6F6E\u6697\u6F29\uFF0C\u8B77\u8237\u6436\u4FEE\uFF08Shift\uFF09\u5207\u83AB\u6020\u6162\uFF01\u300D",
              "zh-CN": "\u4E5D\u9B3C\u5609\u9686\u8083\u7136\u9053\uFF1A\u300C\u51FA\u6708\u4EAC\u5F80\u4E1C\u4FBF\u662F\u9756\u5317\u82E6\u5BD2\u6D77\u57DF\uFF0C\u5F80\u4E1C\u5357\u5219\u9700\u63D0\u9632\u5F71\u94B1\u5C9B\u8FF7\u96FE\u4E0E\u9ED1\u6F6E\u6697\u6F29\uFF0C\u62A4\u8237\u62A2\u4FEE\uFF08Shift\uFF09\u5207\u83AB\u6020\u6162\uFF01\u300D",
              en: 'Kuki Yoshitaka nods solemnly: "East of Tsukikyo lie Jingbei\u2019s demon-haunted waters, while reefs and whirlpools guard the southeast\u2014time your Brace & Repair (Shift) against heavy salvos!"'
            },
            effect: "lore",
            rewardRenown: 6
          }
        ]
      }
    ]
  },
  // 5) 春雨城 — 長峰民國南洋門戶
  {
    id: "chunyu",
    name: {
      "zh-TW": "\u6625\u96E8\u57CE",
      "zh-CN": "\u6625\u96E8\u57CE",
      en: "Chunyu City"
    },
    kingdom: "changfeng",
    kingdomName: KINGDOM_NAMES.changfeng,
    x: gridToWorldX(8),
    z: gridToWorldZ(44),
    radius: 72,
    harborRadius: 270,
    height: 44,
    archStyle: "changfeng",
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u5357\u6D0B\u9580\u6236\u30FB\u5E6B\u6703\u8CA1\u95A5\u8207\u706B\u5668\u5ABD\u7956\u4FE1\u4EF0\u4EA4\u532F\u4E4B\u5730",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u5357\u6D0B\u95E8\u6237\u30FB\u5E2E\u4F1A\u8D22\u9600\u4E0E\u706B\u5668\u5988\u7956\u4FE1\u4EF0\u4EA4\u6C47\u4E4B\u5730",
      en: "Southern gateway of Changfeng Republic\u2014arcade guilds, gunpowder & Mazu shrines"
    },
    specialtyGoods: ["peach_panacea", "gold_sand"],
    demandGoods: ["canal_rice", "merchant_brocade", "hanakasumi_sake", "fushan_iron"],
    buildings: [
      {
        id: "chunyu_pili",
        type: "sect",
        name: {
          "zh-TW": "\u9739\u9742\u5802\u706B\u5668\u7E3D\u5C40",
          "zh-CN": "\u9739\u96F3\u5802\u706B\u5668\u603B\u5C40",
          en: "Thunderbolt Hall Munitions Arsenal"
        },
        sectName: {
          "zh-TW": "\u9739\u9742\u5802",
          "zh-CN": "\u9739\u96F3\u5802",
          en: "Thunderbolt Hall"
        },
        npcName: {
          "zh-TW": "\u9673\u6587\u658C",
          "zh-CN": "\u9648\u6587\u658C",
          en: "Hall Master Chen Wenbin"
        },
        npcTitle: {
          "zh-TW": "\u9739\u9742\u5802\u5802\u4E3B",
          "zh-CN": "\u9739\u96F3\u5802\u5802\u4E3B",
          en: "Grandmaster of Thunderbolt Hall"
        },
        npcAvatar: "\u{1F4A5}",
        npcColor: "#ff5548",
        greeting: {
          "zh-TW": "\u300C\u5357\u6D0B\u96E8\u5BC6\u6F6E\u6FD5\uFF0C\u5C0B\u5E38\u706B\u85E5\u53D7\u6F6E\u4FBF\u555E\uFF0C\u552F\u7368\u6211\u9739\u9742\u5802\u8D64\u785D\u706B\u96F7\u5165\u6C34\u7336\u70B8\uFF01\u8239\u9577\u60F3\u4E0D\u60F3\u7D66\u5EA7\u8266\u914D\u4E00\u9580\u93AE\u6D77\u6BBA\u5668\uFF1F\u300D",
          "zh-CN": "\u300C\u5357\u6D0B\u96E8\u5BC6\u6F6E\u6E7F\uFF0C\u5BFB\u5E38\u706B\u836F\u53D7\u6F6E\u4FBF\u54D1\uFF0C\u552F\u72EC\u6211\u9739\u96F3\u5802\u8D64\u785D\u706B\u96F7\u5165\u6C34\u72B9\u70B8\uFF01\u8239\u957F\u60F3\u4E0D\u60F3\u7ED9\u5EA7\u8230\u914D\u4E00\u95E8\u9547\u6D77\u6740\u5668\uFF1F\u300D",
          en: '"Southern monsoons dampen ordinary powder, yet Thunderbolt Hall\u2019s red-saltpeter sea mines detonate right beneath the waves! Ready to arm your hull?"'
        },
        loreNote: {
          "zh-TW": "\u6625\u96E8\u57CE\u9A0E\u6A13\u6D0B\u884C\u80CC\u5F8C\u4FBF\u662F\u9739\u9742\u5802\u8A66\u7206\u5834\uFF0C\u8D64\u785D\u786B\u78FA\u6C23\u606F\u6DF7\u8457\u5357\u6D0B\u7D30\u96E8\uFF0C\u5A01\u9707\u897F\u5357\u6D77\u76DC\u3002",
          "zh-CN": "\u6625\u96E8\u57CE\u9A91\u697C\u6D0B\u884C\u80CC\u540E\u4FBF\u662F\u9739\u96F3\u5802\u8BD5\u7206\u573A\uFF0C\u8D64\u785D\u786B\u78FA\u6C14\u606F\u6DF7\u7740\u5357\u6D0B\u7EC6\u96E8\uFF0C\u5A01\u9707\u897F\u5357\u6D77\u76D7\u3002",
          en: "Behind Chunyu\u2019s bustling\u9A91\u697C colonnades, Thunderbolt chemists compound waterproof mines that keep Blacktide raiders at bay."
        },
        choices: [
          {
            id: "chunyu_learn_pili",
            label: {
              "zh-TW": "\u5949\u4E0A 130 \u5169\u706B\u85E5\u8CC7\u7814\u7FD2\u300A\u9739\u9742\u9A5A\u6FE4\u96F7\u300B",
              "zh-CN": "\u5949\u4E0A 130 \u4E24\u706B\u836F\u8D44\u7814\u4E60\u300A\u9739\u96F3\u60CA\u6D9B\u96F7\u300B",
              en: "Pay 130 taels munitions fee to learn Thunderbolt Surge Mines"
            },
            resultText: {
              "zh-TW": "\u9673\u6587\u658C\u547D\u5F1F\u5B50\u5C07\u4E00\u6392\u8D64\u9285\u9A5A\u6FE4\u96F7\u88DD\u5165\u4F60\u8239\u5C3E\u6ED1\u69FD\uFF1A\u300C\u6575\u8239\u6562\u8CBC\u8EAB\u570D\u653B\uFF0C\u4E00\u8072\u9739\u9742\u6559\u4ED6\u5011\u5168\u6578\u958B\u82B1\uFF01\u300D",
              "zh-CN": "\u9648\u6587\u658C\u547D\u5F1F\u5B50\u5C06\u4E00\u6392\u8D64\u94DC\u60CA\u6D9B\u96F7\u88C5\u5165\u4F60\u8239\u5C3E\u6ED1\u69FD\uFF1A\u300C\u654C\u8239\u6562\u8D34\u8EAB\u56F4\u653B\uFF0C\u4E00\u58F0\u9739\u96F3\u6559\u4ED6\u4EEC\u5168\u6570\u5F00\u82B1\uFF01\u300D",
              en: 'Chen Wenbin\u2019s disciples fit copper surge-charges along your stern chutes: "If raiders swarm close, light the fuse and blast every hull around you!"'
            },
            effect: "learn_skill",
            skillId: "thunderbolt_blast",
            costGold: 130
          },
          {
            id: "chunyu_lore_pili",
            label: {
              "zh-TW": "\u8ACB\u6559\u9577\u5CF0\u706B\u5668\u8207\u7384\u9435\u9700\u6C42",
              "zh-CN": "\u8BF7\u6559\u957F\u5CF0\u706B\u5668\u4E0E\u7384\u94C1\u9700\u6C42",
              en: "Ask about Changfeng munitions and iron imports"
            },
            resultText: {
              "zh-TW": "\u9673\u6587\u658C\u5606\u9053\uFF1A\u300C\u6625\u96E8\u57CE\u76DB\u7522\u6843\u6797\u9748\u85E5\u8207\u91D1\u74E0\u5DBA\u91D1\u7802\uFF0C\u4F46\u9444\u7832\u6975\u7F3A\u9F8D\u5317\u7684\u91DC\u5C71\u7384\u9435\uFF0C\u8239\u9577\u82E5\u80FD\u904B\u4F86\u5FC5\u6709\u539A\u5229\uFF01\u300D",
              "zh-CN": "\u9648\u6587\u658C\u53F9\u9053\uFF1A\u300C\u6625\u96E8\u57CE\u76DB\u4EA7\u6843\u6797\u7075\u836F\u4E0E\u91D1\u74E0\u5CAD\u91D1\u7802\uFF0C\u4F46\u94F8\u70AE\u6781\u7F3A\u9F99\u5317\u7684\u91DC\u5C71\u7384\u94C1\uFF0C\u8239\u957F\u82E5\u80FD\u8FD0\u6765\u5FC5\u6709\u539A\u5229\uFF01\u300D",
              en: 'Chen Wenbin remarks: "Chunyu overflows with Peach Panacea and Gold Sand, yet our cannon foundries hunger for Fushan Black Iron from Longbei!"'
            },
            effect: "lore",
            rewardRenown: 6
          }
        ]
      },
      {
        id: "chunyu_mazu",
        type: "shrine",
        name: {
          "zh-TW": "\u6625\u96E8\u5ABD\u7956\u5929\u540E\u5BAE",
          "zh-CN": "\u6625\u96E8\u5988\u7956\u5929\u540E\u5BAB",
          en: "Chunyu Mazu Temple of the Sea Goddess"
        },
        npcName: {
          "zh-TW": "\u6797\u9ED8\u5A18\u795D\u5B98",
          "zh-CN": "\u6797\u9ED8\u5A18\u795D\u5B98",
          en: "High Priestess of Mazu"
        },
        npcTitle: {
          "zh-TW": "\u8B77\u6D77\u5EDF\u795D",
          "zh-CN": "\u62A4\u6D77\u5E99\u795D",
          en: "Guardian Priestess of the Southern Tides"
        },
        npcAvatar: "\u{1F3EE}",
        npcColor: "#f5b942",
        greeting: {
          "zh-TW": "\u300C\u5929\u540E\u6148\u822A\uFF0C\u5E87\u4F51\u842C\u6D0B\u821F\u696B\u3002\u8239\u9577\u9060\u4F86\u98A8\u971C\uFF0C\u4E0D\u59A8\u6DFB\u4E00\u76DE\u5E73\u5B89\u7D05\u71C8\uFF0C\u7948\u6C42\u8239\u5805\u5E06\u9806\u3001\u767E\u90AA\u4E0D\u4FB5\u3002\u300D",
          "zh-CN": "\u300C\u5929\u540E\u6148\u822A\uFF0C\u5E87\u4F51\u4E07\u6D0B\u821F\u696B\u3002\u8239\u957F\u8FDC\u6765\u98CE\u971C\uFF0C\u4E0D\u59A8\u6DFB\u4E00\u76CF\u5E73\u5B89\u7EA2\u706F\uFF0C\u7948\u6C42\u8239\u575A\u5E06\u987A\u3001\u767E\u90AA\u4E0D\u4FB5\u3002\u300D",
          en: '"The Heavenly Empress of the Sea watches over every mast. Light a red lantern of safe passage to mend your hull and bless your sails."'
        },
        loreNote: {
          "zh-TW": "\u5929\u540E\u5BAE\u98DB\u9F8D\u526A\u9ECF\u5728\u7159\u96E8\u4E2D\u71A0\u71A0\u751F\u8F1D\uFF0C\u7121\u8AD6\u9577\u5CF0\u5DE8\u8CC8\u9084\u662F\u8DD1\u8239\u6C34\u624B\uFF0C\u51FA\u6E2F\u524D\u5FC5\u4F86\u6B64\u656C\u9999\u7948\u798F\u3002",
          "zh-CN": "\u5929\u540E\u5BAB\u98DE\u9F99\u526A\u9ECF\u5728\u70DF\u96E8\u4E2D\u71A0\u71A0\u751F\u8F89\uFF0C\u65E0\u8BBA\u957F\u5CF0\u5DE8\u8D3E\u8FD8\u662F\u8DD1\u8239\u6C34\u624B\uFF0C\u51FA\u6E2F\u524D\u5FC5\u6765\u6B64\u656C\u9999\u7948\u798F\u3002",
          en: "Incense coils beneath mosaic dragon ridges where tycoons and deckhands alike pray before braving the open ocean."
        },
        choices: [
          {
            id: "chunyu_mazu_blessing",
            label: {
              "zh-TW": "\u6DFB 25 \u5169\u9999\u6CB9\u9322\u7948\u6C42\u5ABD\u7956\u8B77\u822A\u8CDC\u798F\uFF08\u4FEE\u5FA9\u8239\u9AD4\u4E26\u8CDC\u9806\u98A8\uFF09",
              "zh-CN": "\u6DFB 25 \u4E24\u9999\u6CB9\u94B1\u7948\u6C42\u5988\u7956\u62A4\u822A\u8D50\u798F\uFF08\u4FEE\u590D\u8239\u4F53\u5E76\u8D50\u987A\u98CE\uFF09",
              en: "Donate 25 taels for Mazu\u2019s Sea Blessing (full hull repair & blessed wind)"
            },
            resultText: {
              "zh-TW": "\u5929\u540E\u5BAE\u9418\u9F13\u9F4A\u9CF4\uFF0C\u91D1\u5149\u62C2\u904E\u5EA7\u8266\u9F8D\u9AA8\uFF0C\u8239\u9AD4\u640D\u50B7\u76E1\u6578\u7652\u5408\uFF0C\u5E06\u7D22\u9593\u66F4\u7E08\u7E5E\u4E00\u7E37\u8B77\u822A\u6E05\u98A8\uFF01",
              "zh-CN": "\u5929\u540E\u5BAB\u949F\u9F13\u9F50\u9E23\uFF0C\u91D1\u5149\u62C2\u8FC7\u5EA7\u8230\u9F99\u9AA8\uFF0C\u8239\u4F53\u635F\u4F24\u5C3D\u6570\u6108\u5408\uFF0C\u5E06\u7D22\u95F4\u66F4\u8426\u7ED5\u4E00\u7F15\u62A4\u822A\u6E05\u98CE\uFF01",
              en: "Temple bells chime as warm golden light mends every plank of your hull to 100% and fills your rigging with an auspicious tailwind!"
            },
            effect: "heal_blessing",
            costGold: 25,
            rewardRenown: 8
          },
          {
            id: "chunyu_mazu_lore",
            label: {
              "zh-TW": "\u8046\u807D\u5357\u6D0B\u5ABD\u7956\u6551\u96E3\u50B3\u5947",
              "zh-CN": "\u8046\u542C\u5357\u6D0B\u5988\u7956\u6551\u96BE\u4F20\u5947",
              en: "Listen to tales of Mazu\u2019s lantern guiding ships through typhoons"
            },
            resultText: {
              "zh-TW": "\u795D\u5B98\u6EAB\u8A00\u9053\uFF1A\u300C\u6614\u5E74\u5546\u8239\u8FF7\u5931\u65BC\u9ED1\u6F6E\u6697\u7901\uFF0C\u7686\u8CF4\u6D77\u9762\u7D05\u71C8\u5F15\u8DEF\u65B9\u5165\u6625\u96E8\u6E2F\u3002\u5FC3\u5B58\u4EC1\u7FA9\u8005\uFF0C\u56DB\u6D77\u81EA\u6709\u795E\u660E\u8B77\u6301\u3002\u300D",
              "zh-CN": "\u795D\u5B98\u6E29\u8A00\u9053\uFF1A\u300C\u6614\u5E74\u5546\u8239\u8FF7\u5931\u4E8E\u9ED1\u6F6E\u6697\u7901\uFF0C\u7686\u8D56\u6D77\u9762\u7EA2\u706F\u5F15\u8DEF\u65B9\u5165\u6625\u96E8\u6E2F\u3002\u5FC3\u5B58\u4EC1\u4E49\u8005\uFF0C\u56DB\u6D77\u81EA\u6709\u795E\u660E\u62A4\u6301\u3002\u300D",
              en: 'The Priestess smiles gently: "When typhoons blind the compass near Blacktide\u2019s reefs, Mazu\u2019s crimson beacon leads righteous crews safely home."'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      },
      {
        id: "chunyu_fist",
        type: "hall",
        name: {
          "zh-TW": "\u9738\u62F3\u6A13\u78BC\u982D\u7E3D\u8235",
          "zh-CN": "\u9738\u62F3\u697C\u7801\u5934\u603B\u8235",
          en: "Overlord Fist Dockside Guildhall"
        },
        npcName: {
          "zh-TW": "\u91D1\u6B0A",
          "zh-CN": "\u91D1\u6743",
          en: "Boss Jin Quan"
        },
        npcTitle: {
          "zh-TW": "\u62F3\u5E6B\u5E6B\u4E3B",
          "zh-CN": "\u62F3\u5E2E\u5E2E\u4E3B",
          en: "Boss of the Overlord Fist Syndicate"
        },
        npcAvatar: "\u{1F44A}",
        npcColor: "#d97a38",
        greeting: {
          "zh-TW": "\u300C\u6625\u96E8\u57CE\u5341\u4E03\u5EA7\u6D0B\u884C\u78BC\u982D\uFF0C\u5168\u9760\u6211\u9738\u62F3\u6A13\u5144\u5F1F\u625B\u5305\u93AE\u5834\uFF01\u5916\u4F86\u7684\u8239\u9577\uFF0C\u6562\u4E0D\u6562\u4E0A\u64C2\u53F0\u62BC\u4E00\u6CE8\u78BC\u982D\u751F\u6B7B\u62F3\uFF1F\u300D",
          "zh-CN": "\u300C\u6625\u96E8\u57CE\u5341\u4E03\u5EA7\u6D0B\u884C\u7801\u5934\uFF0C\u5168\u9760\u6211\u9738\u62F3\u697C\u5144\u5F1F\u625B\u5305\u9547\u573A\uFF01\u5916\u6765\u7684\u8239\u957F\uFF0C\u6562\u4E0D\u6562\u4E0A\u64C2\u53F0\u62BC\u4E00\u6CE8\u7801\u5934\u751F\u6B7B\u62F3\uFF1F\u300D",
          en: '"Seventeen trading piers in Chunyu answer to Overlord Fist knuckles! Care to put 50 taels on our dockside prize-ring, Captain?"'
        },
        loreNote: {
          "zh-TW": "\u9738\u62F3\u6A13\u638C\u63A7\u6625\u96E8\u57CE\u82E6\u529B\u8207\u91D1\u7802\u8F49\u904B\uFF0C\u6A13\u524D\u64C2\u53F0\u947C\u8072\u9707\u5929\uFF0C\u5E6B\u6703\u8C6A\u5BA2\u4E00\u64F2\u5343\u91D1\u3002",
          "zh-CN": "\u9738\u62F3\u697C\u638C\u63A7\u6625\u96E8\u57CE\u82E6\u529B\u4E0E\u91D1\u7802\u8F6C\u8FD0\uFF0C\u697C\u524D\u64C2\u53F0\u9523\u58F0\u9707\u5929\uFF0C\u5E2E\u4F1A\u8C6A\u5BA2\u4E00\u63B7\u5343\u91D1\u3002",
          en: "Bronze gongs echo from the waterfront boxing stage where Changfeng syndicate bosses wager gold dust."
        },
        choices: [
          {
            id: "chunyu_wager",
            label: {
              "zh-TW": "\u62BC\u6CE8 50 \u5169\u53C3\u8207\u78BC\u982D\u62F3\u8CFD\u5F69\u76E4",
              "zh-CN": "\u62BC\u6CE8 50 \u4E24\u53C2\u4E0E\u7801\u5934\u62F3\u8D5B\u5F69\u76D8",
              en: "Wager 50 taels on the dockside championship bout"
            },
            resultText: {
              "zh-TW": "\u64C2\u53F0\u4E0A\u4E00\u8A18\u5D29\u5C71\u9435\u62F3\u5B9A\u4E7E\u5764\uFF01\u91D1\u6B0A\u54C8\u54C8\u5927\u7B11\uFF0C\u5C07 115 \u5169\u5F69\u9280\u63A8\u5230\u4F60\u9762\u524D\uFF1A\u300C\u597D\u773C\u5149\uFF0C\u5920\u670B\u53CB\uFF01\u300D",
              "zh-CN": "\u64C2\u53F0\u4E0A\u4E00\u8BB0\u5D29\u5C71\u94C1\u62F3\u5B9A\u4E7E\u5764\uFF01\u91D1\u6743\u54C8\u54C8\u5927\u7B11\uFF0C\u5C06 115 \u4E24\u5F69\u94F6\u63A8\u5230\u4F60\u9762\u524D\uFF1A\u300C\u597D\u773C\u5149\uFF0C\u591F\u670B\u53CB\uFF01\u300D",
              en: 'A thunderous uppercut settles the bout! Boss Jin Quan slides 115 taels across the table: "Sharp eye for talent, friend!"'
            },
            effect: "wager",
            costGold: 50,
            rewardGold: 115,
            rewardRenown: 15
          }
        ]
      }
    ]
  },
  // 6) 靖北港 — 四國聯防北境要塞
  {
    id: "jingbei",
    name: {
      "zh-TW": "\u9756\u5317\u6E2F",
      "zh-CN": "\u9756\u5317\u6E2F",
      en: "Jingbei Fortress Port"
    },
    kingdom: "coalition",
    kingdomName: KINGDOM_NAMES.coalition,
    x: gridToWorldX(25),
    z: gridToWorldZ(1),
    radius: 74,
    harborRadius: 280,
    height: 52,
    archStyle: "coalition",
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u56DB\u570B\u806F\u9632\u5317\u5883\u8981\u585E\u30FB\u300C\u5171\u5B88\u6B64\u571F\uFF0C\u4E0D\u9000\u534A\u6B65\u300D\u76F4\u9762\u5BD2\u5317\u5996\u8ECD",
      "zh-CN": "\u56DB\u56FD\u8054\u9632\u5317\u5883\u8981\u585E\u30FB\u300C\u5171\u5B88\u6B64\u571F\uFF0C\u4E0D\u9000\u534A\u6B65\u300D\u76F4\u9762\u5BD2\u5317\u5996\u519B",
      en: 'Four-Kingdoms northern bulwark\u2014"Guard this soil together, not half a step back"'
    },
    specialtyGoods: ["demon_core_good", "night_pearl"],
    demandGoods: ["canal_rice", "fushan_iron", "deep_elixir", "peach_panacea"],
    buildings: [
      {
        id: "jingbei_zhenyao",
        type: "hall",
        name: {
          "zh-TW": "\u93AE\u5996\u53F8\u5317\u6E9F\u5E25\u5E9C",
          "zh-CN": "\u9547\u5996\u53F8\u5317\u6E9F\u5E05\u5E9C",
          en: "Demon-Quelling Marshal\u2019s Citadel"
        },
        npcName: {
          "zh-TW": "\u97D3\u5CB3",
          "zh-CN": "\u97E9\u5CB3",
          en: "Marshal Han Yue"
        },
        npcTitle: {
          "zh-TW": "\u93AE\u5996\u53F8\u5927\u90FD\u7763",
          "zh-CN": "\u9547\u5996\u53F8\u5927\u90FD\u7763",
          en: "Grand Marshal of the Demon-Quelling Command"
        },
        npcAvatar: "\u{1F6E1}\uFE0F",
        npcColor: "#62c3ff",
        greeting: {
          "zh-TW": "\u300C\u300A\u9756\u5317\u76DF\u7D04\u300B\u6709\u8A93\uFF1A\u300E\u5171\u5B88\u6B64\u571F\uFF0C\u4E0D\u9000\u534A\u6B65\uFF01\u300F\u4E03\u5C3E\u5996\u72D0\u7684\u5BD2\u5317\u5996\u8266\u8FD1\u65E5\u983B\u72AF\u5317\u6E9F\uFF0C\u51E1\u65AC\u5996\u596A\u6838\u4E4B\u8239\u9577\uFF0C\u5E25\u5E9C\u91CD\u8CDE\u4E0D\u541D\uFF01\u300D",
          "zh-CN": "\u300C\u300A\u9756\u5317\u76DF\u7EA6\u300B\u6709\u8A93\uFF1A\u300E\u5171\u5B88\u6B64\u571F\uFF0C\u4E0D\u9000\u534A\u6B65\uFF01\u300F\u4E03\u5C3E\u5996\u72D0\u7684\u5BD2\u5317\u5996\u8230\u8FD1\u65E5\u9891\u72AF\u5317\u6E9F\uFF0C\u51E1\u65A9\u5996\u593A\u6838\u4E4B\u8239\u957F\uFF0C\u5E05\u5E9C\u91CD\u8D4F\u4E0D\u541D\uFF01\u300D",
          en: `"The Oath of Jingbei binds all four realms: 'Guard this soil together\u2014not half a step back!' The Seven-Tailed Demon Fox sends her spectral warships south; bring me their Demon Cores for coalition honors!"`
        },
        loreNote: {
          "zh-TW": "\u7384\u51B0\u5DE8\u77F3\u7BC9\u6210\u7684\u9756\u5317\u6E2F\u57CE\u982D\u98C4\u63DA\u8457\u5546\u696D\u5171\u548C\u3001\u9806\u5929\u3001\u6708\u51FA\u3001\u9577\u5CF0\u56DB\u570B\u6230\u65D7\uFF0C\u76DF\u7D04\u77F3\u7891\u77D7\u7ACB\u98A8\u96EA\u4E4B\u4E2D\u3002",
          "zh-CN": "\u7384\u51B0\u5DE8\u77F3\u7B51\u6210\u7684\u9756\u5317\u6E2F\u57CE\u5934\u98D8\u626C\u7740\u5546\u4E1A\u5171\u548C\u3001\u987A\u5929\u3001\u6708\u51FA\u3001\u957F\u5CF0\u56DB\u56FD\u6218\u65D7\uFF0C\u76DF\u7EA6\u77F3\u7891\u77D7\u7ACB\u98CE\u96EA\u4E4B\u4E2D\u3002",
          en: "Banners of Republic, Shuntian, Moonrise, and Changfeng snap side by side above basalt sea-walls facing the frozen north."
        },
        choices: [
          {
            id: "jingbei_exchange_core",
            label: {
              "zh-TW": "\u4E0A\u7E73\u5BD2\u5317\u5996\u6838\u63DB\u53D6\u56DB\u570B\u8ECD\u529F\u8CDE\u9280\uFF08\u6BCF\u679A\u8CDE 220 \u5169\uFF09",
              "zh-CN": "\u4E0A\u7F34\u5BD2\u5317\u5996\u6838\u6362\u53D6\u56DB\u56FD\u519B\u529F\u8D4F\u94F6\uFF08\u6BCF\u679A\u8D4F 220 \u4E24\uFF09",
              en: "Turn in a Northern Demon Core for Coalition war bounty (220 taels)"
            },
            resultText: {
              "zh-TW": "\u97D3\u5CB3\u96D9\u624B\u63A5\u904E\u5996\u6838\u5C01\u5165\u7384\u9435\u5323\uFF0C\u62B1\u62F3\u8085\u7ACB\uFF1A\u300C\u58EF\u54C9\u7FA9\u58EB\uFF01\u6B64\u4E43\u5317\u6E9F\u5927\u6377\uFF0C\u5949\u56DB\u570B\u806F\u9632\u8ECD\u529F\u9280 220 \u5169\uFF01\u300D",
              "zh-CN": "\u97E9\u5CB3\u53CC\u624B\u63A5\u8FC7\u5996\u6838\u5C01\u5165\u7384\u94C1\u5323\uFF0C\u62B1\u62F3\u8083\u7ACB\uFF1A\u300C\u58EE\u54C9\u4E49\u58EB\uFF01\u6B64\u4E43\u5317\u6E9F\u5927\u6377\uFF0C\u5949\u56DB\u56FD\u8054\u9632\u519B\u529F\u94F6 220 \u4E24\uFF01\u300D",
              en: 'Marshal Han Yue seals the frost-core in an iron coffer and salutes: "Valiant captain! Accept 220 taels and high renown from the Four-Kingdoms Command!"'
            },
            effect: "exchange_core",
            rewardGold: 220,
            rewardRenown: 35
          },
          {
            id: "jingbei_lore_pact",
            label: {
              "zh-TW": "\u77BB\u4EF0\u300A\u9756\u5317\u76DF\u7D04\u300B\u77F3\u7891",
              "zh-CN": "\u77BB\u4EF0\u300A\u9756\u5317\u76DF\u7EA6\u300B\u77F3\u7891",
              en: "Read the Stele of the Jingbei Pact"
            },
            resultText: {
              "zh-TW": "\u7891\u6587\u523B\u8457\uFF1A\u300C\u56DB\u570B\u96D6\u6B8A\u653F\u7570\u4FD7\uFF0C\u7136\u5317\u6E9F\u5996\u798D\u7576\u524D\uFF0C\u51E1\u6211\u4EBA\u65CF\u821F\u5E2B\uFF0C\u5171\u5B88\u6B64\u571F\uFF0C\u4E0D\u9000\u534A\u6B65\uFF01\u300D\u8B80\u7F77\u80F8\u4E2D\u8C6A\u6C23\u9813\u751F\u3002",
              "zh-CN": "\u7891\u6587\u523B\u7740\uFF1A\u300C\u56DB\u56FD\u867D\u6B8A\u653F\u5F02\u4FD7\uFF0C\u7136\u5317\u6E9F\u5996\u7978\u5F53\u524D\uFF0C\u51E1\u6211\u4EBA\u65CF\u821F\u5E08\uFF0C\u5171\u5B88\u6B64\u571F\uFF0C\u4E0D\u9000\u534A\u6B65\uFF01\u300D\u8BFB\u7F62\u80F8\u4E2D\u8C6A\u6C14\u987F\u751F\u3002",
              en: 'Carved into frost-rimed granite: "Though our four realms differ in crown and custom, before the northern abyss we stand as one\u2014guard this soil together, not half a step back!"'
            },
            effect: "lore",
            rewardRenown: 10
          }
        ]
      },
      {
        id: "jingbei_supply",
        type: "shrine",
        name: {
          "zh-TW": "\u806F\u8ECD\u8ECD\u91AB\u71DF",
          "zh-CN": "\u8054\u519B\u519B\u533B\u8425",
          en: "Coalition Field Infirmary & Repair Dock"
        },
        npcName: {
          "zh-TW": "\u767D\u82B7\u4ED9\u59D1",
          "zh-CN": "\u767D\u82B7\u4ED9\u59D1",
          en: "Healer-Immortal Baizhi"
        },
        npcTitle: {
          "zh-TW": "\u96A8\u8ECD\u91AB\u5B98",
          "zh-CN": "\u968F\u519B\u533B\u5B98",
          en: "Chief Coalition Fleet Physician"
        },
        npcAvatar: "\u2744\uFE0F",
        npcColor: "#9be3ff",
        greeting: {
          "zh-TW": "\u300C\u5317\u6E9F\u5996\u6C23\u4FB5\u9AA8\u3001\u51B0\u51CC\u5272\u8239\u3002\u8239\u9577\u82E5\u81EA\u524D\u7DDA\u82E6\u6230\u6B78\u4F86\uFF0C\u5FEB\u8B93\u8ECD\u91AB\u71DF\u8207\u5DE5\u5175\u66FF\u4F60\u5011\u9A45\u5BD2\u4FEE\u8239\u5427\u3002\u300D",
          "zh-CN": "\u300C\u5317\u6E9F\u5996\u6C14\u4FB5\u9AA8\u3001\u51B0\u51CC\u5272\u8239\u3002\u8239\u957F\u82E5\u81EA\u524D\u7EBF\u82E6\u6218\u5F52\u6765\uFF0C\u5FEB\u8BA9\u519B\u533B\u8425\u4E0E\u5DE5\u5175\u66FF\u4F60\u4EEC\u9A71\u5BD2\u4FEE\u8239\u5427\u3002\u300D",
          en: '"Northern demon-miasma chills the marrow and rimes the hull. Let our medics and sappers mend your ship before you sail back into the ice."'
        },
        loreNote: {
          "zh-TW": "\u8ECD\u91AB\u71DF\u85E5\u7210\u71AC\u716E\u8457\u91D1\u9F0E\u88DC\u6C23\u6563\u8207\u6625\u96E8\u6843\u6797\u9748\u85E5\uFF0C\u56DB\u570B\u5DE5\u5175\u96A8\u6642\u5F85\u547D\u6436\u4FEE\u53D7\u640D\u6230\u8266\u3002",
          "zh-CN": "\u519B\u533B\u8425\u836F\u7089\u71AC\u716E\u7740\u91D1\u9F0E\u8865\u6C14\u6563\u4E0E\u6625\u96E8\u6843\u6797\u7075\u836F\uFF0C\u56DB\u56FD\u5DE5\u5175\u968F\u65F6\u5F85\u547D\u62A2\u4FEE\u53D7\u635F\u6218\u8230\u3002",
          en: "Braziers simmer with Deep-Sea Qi Powder and Peach Panacea while coalition engineers patch battle-scarred hulls."
        },
        choices: [
          {
            id: "jingbei_heal",
            label: {
              "zh-TW": "\u652F\u4ED8 20 \u5169\u8ECD\u9700\u8CBB\u7DCA\u6025\u6574\u4FEE\u4E26\u9818\u53D7\u9A45\u5BD2\u85E5\u6E6F",
              "zh-CN": "\u652F\u4ED8 20 \u4E24\u519B\u9700\u8D39\u7D27\u6025\u6574\u4FEE\u5E76\u9886\u53D7\u9A71\u5BD2\u836F\u6C64",
              en: "Pay 20 taels requisition fee for full emergency repair & warming tonic"
            },
            resultText: {
              "zh-TW": "\u5DE5\u5175\u8FC5\u901F\u66F4\u63DB\u53D7\u640D\u8239\u677F\uFF0C\u767D\u82B7\u4ED9\u59D1\u5949\u4E0A\u71B1\u9A30\u9A30\u7684\u9748\u85E5\u6E6F\uFF0C\u8239\u9AD4\u5B8C\u597D\u5982\u521D\u4E14\u58EB\u6C23\u5927\u632F\uFF01",
              "zh-CN": "\u5DE5\u5175\u8FC5\u901F\u66F4\u6362\u53D7\u635F\u8239\u677F\uFF0C\u767D\u82B7\u4ED9\u59D1\u5949\u4E0A\u70ED\u817E\u817E\u7684\u7075\u836F\u6C64\uFF0C\u8239\u4F53\u5B8C\u597D\u5982\u521D\u4E14\u58EB\u6C14\u5927\u632F\uFF01",
              en: "Coalition carpenters replace every splintered plank while Healer Baizhi\u2019s herbal draught restores your crew and grants a tailwind!"
            },
            effect: "heal_blessing",
            costGold: 20,
            rewardRenown: 6
          }
        ]
      }
    ]
  },
  // 7) 黑潮之港 — 海盜王盟巢穴
  {
    id: "blacktide",
    name: {
      "zh-TW": "\u9ED1\u6F6E\u4E4B\u6E2F",
      "zh-CN": "\u9ED1\u6F6E\u4E4B\u6E2F",
      en: "Blacktide Haven"
    },
    kingdom: "outlaw",
    kingdomName: KINGDOM_NAMES.outlaw,
    x: gridToWorldX(22),
    z: gridToWorldZ(31),
    radius: 64,
    harborRadius: 230,
    height: 38,
    archStyle: "outlaw",
    isSafeHarbor: false,
    // Lawless pirate reef cove—dockable inside harborRadius, but no safe sanctuary!
    tagline: {
      "zh-TW": "\u6697\u7901\u74B0\u7E5E\u7684\u6D77\u76DC\u738B\u76DF\u5DE2\u7A74\u30FB\u9ED1\u5E02\u73E0\u5BF6\u8207\u4EA1\u547D\u6C34\u624B\u805A\u96C6\u5730",
      "zh-CN": "\u6697\u7901\u73AF\u7ED5\u7684\u6D77\u76D7\u738B\u76DF\u5DE2\u7A74\u30FB\u9ED1\u5E02\u73E0\u5B9D\u4E0E\u4EA1\u547D\u6C34\u624B\u805A\u96C6\u5730",
      en: "Reef-ringed stronghold of the Pirate Kings\u2014black-market jewels & cutthroat crews"
    },
    specialtyGoods: ["south_pearl", "plundered_gems"],
    demandGoods: ["hanakasumi_sake", "gold_sand", "ginmi_silver", "night_pearl"],
    buildings: [
      {
        id: "blacktide_throne",
        type: "sect",
        name: {
          "zh-TW": "\u9ED1\u6F6E\u9AB7\u9ACF\u738B\u5EA7\u5EF3",
          "zh-CN": "\u9ED1\u6F6E\u9AB7\u9AC5\u738B\u5EA7\u5385",
          en: "Blacktide Skull-Throne Hall"
        },
        sectName: {
          "zh-TW": "\u6D77\u76DC\u738B\u76DF",
          "zh-CN": "\u6D77\u76D7\u738B\u76DF",
          en: "Pirate Kings League"
        },
        npcName: {
          "zh-TW": "\u5FB7\u96F7\u514B\u300C\u9ED1\u6F6E\u4E4B\u7259\u300D\uFF06 \u4F0A\u838E\u8C9D\u723E\u300C\u8840\u8272\u5973\u7687\u300D",
          "zh-CN": "\u5FB7\u96F7\u514B\u300C\u9ED1\u6F6E\u4E4B\u7259\u300D\uFF06 \u4F0A\u838E\u8D1D\u5C14\u300C\u8840\u8272\u5973\u7687\u300D",
          en: 'Drake "Fang of Blacktide" & Isabel "Crimson Empress"'
        },
        npcTitle: {
          "zh-TW": "\u842C\u6D0B\u6D77\u76DC\u96D9\u738B",
          "zh-CN": "\u4E07\u6D0B\u6D77\u76D7\u53CC\u738B",
          en: "Co-Sovereigns of the Pirate Kings League"
        },
        npcAvatar: "\u{1F3F4}\u200D\u2620\uFE0F",
        npcColor: "#e03e52",
        greeting: {
          "zh-TW": "\u300C\u6562\u628A\u8239\u958B\u9032\u9ED1\u6F6E\u6697\u7901\u7684\u4EBA\uFF0C\u4E0D\u662F\u80A5\u7F8A\u5C31\u662F\u771F\u689F\u96C4\uFF01\u5728\u9019\u5152\u6C92\u6709\u56DB\u570B\u738B\u6CD5\uFF0C\u53EA\u6709\u706B\u7832\u3001\u70C8\u9152\u548C\u9EC3\u91D1\u8AAA\u4E86\u7B97\uFF01\u300D",
          "zh-CN": "\u300C\u6562\u628A\u8239\u5F00\u8FDB\u9ED1\u6F6E\u6697\u7901\u7684\u4EBA\uFF0C\u4E0D\u662F\u80A5\u7F8A\u5C31\u662F\u771F\u67AD\u96C4\uFF01\u5728\u8FD9\u513F\u6CA1\u6709\u56DB\u56FD\u738B\u6CD5\uFF0C\u53EA\u6709\u706B\u70AE\u3001\u70C8\u9152\u548C\u9EC4\u91D1\u8BF4\u4E86\u7B97\uFF01\u300D",
          en: '"Anyone steering past Blacktide\u2019s jagged fangs is either fat prey or a true sea-wolf! Out here no royal edict holds\u2014only broadsides, sake, and gold!"'
        },
        loreNote: {
          "zh-TW": "\u7531\u5DE8\u578B\u6C89\u8239\u6B98\u9AB8\u62FC\u7BC9\u800C\u6210\u7684\u9AB7\u9ACF\u738B\u5EA7\u5EF3\u71C8\u706B\u7329\u7D05\uFF0C\u552F\u6709\u6B64\u6E2F\u7684\u6C34\u624B\u62DB\u52DF\u8655\u80FD\u96C7\u5230\u300C\u9ED1\u6F6E\u6D77\u76DC\u773E\u300D\u3002",
          "zh-CN": "\u7531\u5DE8\u578B\u6C89\u8239\u6B8B\u9AB8\u62FC\u7B51\u800C\u6210\u7684\u9AB7\u9AC5\u738B\u5EA7\u5385\u706F\u706B\u7329\u7EA2\uFF0C\u552F\u6709\u6B64\u6E2F\u7684\u6C34\u624B\u62DB\u52DF\u5904\u80FD\u96C7\u5230\u300C\u9ED1\u6F6E\u6D77\u76D7\u4F17\u300D\u3002",
          en: "Built from upturned galleon ribs lit by crimson lanterns\u2014only in Blacktide\u2019s tavern can captains recruit Blacktide Raider Crews."
        },
        choices: [
          {
            id: "blacktide_learn_fury",
            label: {
              "zh-TW": "\u5949\u4E0A 140 \u5169\u8840\u9152\u9280\u6C42\u6388\u300A\u6012\u6FE4\u72C2\u64CA\u300B",
              "zh-CN": "\u5949\u4E0A 140 \u4E24\u8840\u9152\u94F6\u6C42\u6388\u300A\u6012\u6D9B\u72C2\u51FB\u300B",
              en: "Pay 140 taels blood-grog tribute to learn Blacktide Raging Broadside"
            },
            resultText: {
              "zh-TW": "\u5FB7\u96F7\u514B\u4E00\u5200\u5288\u958B\u9152\u6876\uFF0C\u4F0A\u838E\u8C9D\u723E\u5C07\u8840\u8272\u6D77\u76DC\u65D7\u64F2\u4E0A\u4F60\u6845\u6746\uFF1A\u300C\u8A18\u4F4F\uFF01\u6012\u6FE4\u4E00\u8D77\uFF0C\u96D9\u8237\u77AC\u88DD\u9023\u8F5F\uFF0C\u8AB0\u4E5F\u5225\u60F3\u6D3B\u8457\u96E2\u958B\uFF01\u300D",
              "zh-CN": "\u5FB7\u96F7\u514B\u4E00\u5200\u5288\u5F00\u9152\u6876\uFF0C\u4F0A\u838E\u8D1D\u5C14\u5C06\u8840\u8272\u6D77\u76D7\u65D7\u63B7\u4E0A\u4F60\u6845\u6746\uFF1A\u300C\u8BB0\u4F4F\uFF01\u6012\u6D9B\u4E00\u8D77\uFF0C\u53CC\u8237\u77AC\u88C5\u8FDE\u8F70\uFF0C\u8C01\u4E5F\u522B\u60F3\u6D3B\u7740\u79BB\u5F00\uFF01\u300D",
              en: 'Drake cleaves a rum cask while Isabel tosses a crimson pennant to your mast: "Unleash the fury\u2014instant double-broadside reload and hull surge in the heat of battle!"'
            },
            effect: "learn_skill",
            skillId: "blacktide_fury",
            costGold: 140
          },
          {
            id: "blacktide_wager_dice",
            label: {
              "zh-TW": "\u8207\u96D9\u738B\u8C6A\u8CED\u9ED1\u6F6E\u9AB7\u9ACF\u9AB0\uFF08\u62BC\u6CE8 80 \u5169\uFF09",
              "zh-CN": "\u4E0E\u53CC\u738B\u8C6A\u8D4C\u9ED1\u6F6E\u9AB7\u9AC5\u9AB0\uFF08\u62BC\u6CE8 80 \u4E24\uFF09",
              en: "Roll high-stakes Skull Dice with the Pirate Kings (wager 80 taels)"
            },
            resultText: {
              "zh-TW": "\u4E09\u9846\u9BE8\u9AA8\u9AB0\u5728\u5315\u9996\u5C16\u65C1\u8F49\u51FA\u4E09\u500B\u6EFF\u9EDE\u9AB7\u9ACF\uFF01\u4F0A\u838E\u8C9D\u723E\u5439\u4E86\u8072\u53E3\u54E8\uFF0C\u723D\u5FEB\u63A8\u4F86 185 \u5169\u52AB\u63A0\u9280\uFF01",
              "zh-CN": "\u4E09\u9897\u9CB8\u9AA8\u9AB0\u5728\u5315\u9996\u5C16\u65C1\u8F6C\u51FA\u4E09\u4E2A\u6EE1\u70B9\u9AB7\u9AC5\uFF01\u4F0A\u838E\u8D1D\u5C14\u5439\u4E86\u58F0\u53E3\u54E8\uFF0C\u723D\u5FEB\u63A8\u6765 185 \u4E24\u52AB\u63A0\u94F6\uFF01",
              en: "Three whalebone dice spin beside a dagger point\u2014triple skulls! Isabel whistles in admiration and shoves 185 taels of plunder across the barrel!"
            },
            effect: "wager",
            costGold: 80,
            rewardGold: 185,
            rewardRenown: 22
          },
          {
            id: "blacktide_lore_pirates",
            label: {
              "zh-TW": "\u6253\u807D\u9ED1\u5E02\u73CD\u5BF6\u8207\u9ED1\u6F6E\u6D77\u76DC\u773E",
              "zh-CN": "\u6253\u542C\u9ED1\u5E02\u73CD\u5B9D\u4E0E\u9ED1\u6F6E\u6D77\u76D7\u4F17",
              en: "Ask about black-market pearls and Blacktide Raider Crews"
            },
            resultText: {
              "zh-TW": "\u5FB7\u96F7\u514B\u7370\u7B11\u9053\uFF1A\u300C\u672C\u6E2F\u7684\u5357\u6D77\u73CD\u73E0\u8207\u52AB\u4F86\u7684\u73E0\u5BF6\u904B\u53BB\u56DB\u570B\u5927\u57CE\u90FD\u662F\u66B4\u5229\uFF0C\u5225\u5FD8\u4E86\u53BB\u300E\u6C34\u624B\u62DB\u52DF\u300F\u96C7\u4E00\u968A\u9ED1\u6F6E\u6D77\u76DC\u773E\uFF0C\u6D77\u4E0A\u6488\u9280\u518D\u591A\u5169\u6210\u534A\uFF01\u300D",
              "zh-CN": "\u5FB7\u96F7\u514B\u72DE\u7B11\u9053\uFF1A\u300C\u672C\u6E2F\u7684\u5357\u6D77\u73CD\u73E0\u4E0E\u52AB\u6765\u7684\u73E0\u5B9D\u8FD0\u53BB\u56DB\u56FD\u5927\u57CE\u90FD\u662F\u66B4\u5229\uFF0C\u522B\u5FD8\u4E86\u53BB\u300E\u6C34\u624B\u62DB\u52DF\u300F\u96C7\u4E00\u961F\u9ED1\u6F6E\u6D77\u76D7\u4F17\uFF0C\u6D77\u4E0A\u635E\u94F6\u518D\u591A\u4E24\u6210\u534A\uFF01\u300D",
              en: 'Drake grins fiercely: "Fence our South-Sea Pearls and Plundered Jewels in royal ports for huge profits\u2014and hire our Blacktide Raider Crew for +25% sea plunder!"'
            },
            effect: "lore",
            rewardRenown: 7
          }
        ]
      }
    ]
  },
  // 8) 劍潮島（鶚嶼） — 萬洋南境奇景秘境
  {
    id: "jianchao",
    name: {
      "zh-TW": "\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09",
      "zh-CN": "\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09",
      en: "Sword-Tide Isle (Osprey Islet)"
    },
    kingdom: "shuntian",
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(38),
    z: gridToWorldZ(42),
    radius: 60,
    harborRadius: 220,
    height: 56,
    archStyle: "jianchao",
    isDiscoveryOnly: true,
    isSafeHarbor: false,
    tagline: {
      "zh-TW": "\u842C\u6D0B\u5357\u5883\u5947\u666F\u30FB\u98A8\u66B4\u4E4B\u591C\u767E\u528D\u9F4A\u9CF4\u7684\u53E4\u528D\u5B64\u5DBC",
      "zh-CN": "\u4E07\u6D0B\u5357\u5883\u5947\u666F\u30FB\u98CE\u66B4\u4E4B\u591C\u767E\u5251\u9F50\u9E23\u7684\u53E4\u5251\u5B64\u5C7F",
      en: "Southern sea wonder\u2014solitary crag where a hundred ancient swords sing in the tide"
    },
    discoveryText: {
      "zh-TW": "\u767C\u73FE\u842C\u6D0B\u79D8\u5883\u3010\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09\u3011\uFF01\u6D77\u6D6A\u62CD\u64CA\u53E4\u528D\u77F3\u9699\uFF0C\u528D\u6C23\u6C96\u9704\uFF0C\u7372\u8CDE\u9280 120 \u5169\u3001\u8072\u671B +35\uFF01",
      "zh-CN": "\u53D1\u73B0\u4E07\u6D0B\u79D8\u5883\u3010\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09\u3011\uFF01\u6D77\u6D6A\u62CD\u51FB\u53E4\u5251\u77F3\u9699\uFF0C\u5251\u6C14\u51B2\u9704\uFF0C\u83B7\u8D4F\u94F6 120 \u4E24\u3001\u58F0\u671B +35\uFF01",
      en: "Charted Myriad Sea Wonder [Sword-Tide Isle]! Waves surge through ancient blade-cleft rocks as sword-qi rings skyward: +120 taels, +35 Renown!"
    },
    discoveryGold: 120,
    discoveryRenown: 35,
    specialtyGoods: [],
    demandGoods: [],
    buildings: []
  },
  // 9) 影錢島 — 迷霧暗礁藏寶秘島
  {
    id: "yingqian",
    name: {
      "zh-TW": "\u5F71\u9322\u5CF6",
      "zh-CN": "\u5F71\u94B1\u5C9B",
      en: "Shadow-Coin Isle"
    },
    kingdom: "republic",
    kingdomName: KINGDOM_NAMES.republic,
    x: gridToWorldX(20),
    z: gridToWorldZ(20),
    radius: 60,
    harborRadius: 220,
    height: 34,
    archStyle: "yingqian",
    isDiscoveryOnly: true,
    isSafeHarbor: false,
    tagline: {
      "zh-TW": "\u8FF7\u9727\u6697\u7901\u9593\u7684\u53E4\u8001\u85CF\u5BF6\u79D8\u5CF6\u30FB\u6B98\u5B58\u820A\u671D\u9285\u9322\u77F3\u9663",
      "zh-CN": "\u8FF7\u96FE\u6697\u7901\u95F4\u7684\u53E4\u8001\u85CF\u5B9D\u79D8\u5C9B\u30FB\u6B8B\u5B58\u65E7\u671D\u94DC\u94B1\u77F3\u9635",
      en: "Mist-shrouded treasure reef preserving ancient stone coin monoliths"
    },
    discoveryText: {
      "zh-TW": "\u767C\u73FE\u842C\u6D0B\u79D8\u5883\u3010\u5F71\u9322\u5CF6\u3011\uFF01\u65BC\u53E4\u9322\u77F3\u9663\u4E2D\u8D77\u51FA\u6C89\u8239\u79D8\u9280\uFF0C\u7372\u8CDE\u9280 110 \u5169\u3001\u8072\u671B +30\uFF01",
      "zh-CN": "\u53D1\u73B0\u4E07\u6D0B\u79D8\u5883\u3010\u5F71\u94B1\u5C9B\u3011\uFF01\u4E8E\u53E4\u94B1\u77F3\u9635\u4E2D\u8D77\u51FA\u6C89\u8239\u79D8\u94F6\uFF0C\u83B7\u8D4F\u94F6 110 \u4E24\u3001\u58F0\u671B +30\uFF01",
      en: "Charted Myriad Sea Wonder [Shadow-Coin Isle]! Recovered sunken silver caches beneath ancient coin monoliths: +110 taels, +30 Renown!"
    },
    discoveryGold: 110,
    discoveryRenown: 30,
    specialtyGoods: [],
    demandGoods: [],
    buildings: []
  },
  // 10) 峰北市 — 長峰民國北境港都
  {
    id: "fengbei",
    name: {
      "zh-TW": "\u5CF0\u5317\u5E02",
      "zh-CN": "\u5CF0\u5317\u5E02",
      en: "Fengbei City"
    },
    kingdom: "changfeng",
    kingdomName: KINGDOM_NAMES.changfeng,
    x: gridToWorldX(8),
    z: gridToWorldZ(32),
    radius: 70,
    harborRadius: 270,
    height: 44,
    archStyle: "changfeng",
    isDiscoveryOnly: false,
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u9577\u5CF0\u5317\u5883\u6E2F\u90FD\u30FB\u591C\u5E02\u55A7\u9A30\u3001\u9ED1\u767D\u4EA4\u932F\uFF0C\u91D1\u74E0\u7926\u8108\u8207\u62F3\u5E6B\u3001\u9739\u9742\u5802\u4E26\u7ACB",
      "zh-CN": "\u957F\u5CF0\u5317\u5883\u6E2F\u90FD\u30FB\u591C\u5E02\u55A7\u817E\u3001\u9ED1\u767D\u4EA4\u9519\uFF0C\u91D1\u74E0\u77FF\u8109\u4E0E\u62F3\u5E2E\u3001\u9739\u96F3\u5802\u5E76\u7ACB",
      en: "Bustling northern Changfeng harbor of night markets, gold-vein syndicates, Fist Guilds, and Thunderbolt Hall"
    },
    specialtyGoods: ["gold_sand", "peach_panacea"],
    demandGoods: ["fushan_iron", "hanakasumi_sake", "silk_bolt", "sea_salt"],
    buildings: [
      {
        id: "fengbei_night_market",
        type: "market",
        name: {
          "zh-TW": "\u5CF0\u5317\u591C\u5E02\u5546\u884C",
          "zh-CN": "\u5CF0\u5317\u591C\u5E02\u5546\u884C",
          en: "Fengbei Night-Market Guild"
        },
        npcName: {
          "zh-TW": "\u6797\u9435\u7B97",
          "zh-CN": "\u6797\u94C1\u7B97",
          en: "Broker Lin Tiesuan"
        },
        npcTitle: {
          "zh-TW": "\u5CF0\u5317\u591C\u5E02\u7E3D\u638C\u6AC3",
          "zh-CN": "\u5CF0\u5317\u591C\u5E02\u603B\u638C\u67DC",
          en: "Chief Factor of the Fengbei Night Bazaar"
        },
        npcAvatar: "\u{1F3EE}",
        npcColor: "#e69b3a",
        greeting: {
          "zh-TW": "\u300C\u5CF0\u5317\u6E2F\u5165\u591C\u624D\u771F\u6B63\u958B\u5E02\uFF01\u91D1\u74E0\u7926\u7802\u3001\u5357\u5DBA\u6843\u85E5\u5728\u6B64\u532F\u6D41\uFF0C\u9ED1\u767D\u5169\u9053\u90FD\u5728\u71C8\u7C60\u4E0B\u8AC7\u751F\u610F\u3002\u8239\u9577\u60F3\u807D\u9EDE\u5317\u5CB8\u884C\u60C5\uFF0C\u9084\u662F\u62BC\u4E00\u76E4\u7926\u8108\u8CED\u5C40\uFF1F\u300D",
          "zh-CN": "\u300C\u5CF0\u5317\u6E2F\u5165\u591C\u624D\u771F\u6B63\u5F00\u5E02\uFF01\u91D1\u74E0\u77FF\u7802\u3001\u5357\u5CAD\u6843\u836F\u5728\u6B64\u6C47\u6D41\uFF0C\u9ED1\u767D\u4E24\u9053\u90FD\u5728\u706F\u7B3C\u4E0B\u8C08\u751F\u610F\u3002\u8239\u957F\u60F3\u542C\u70B9\u5317\u5CB8\u884C\u60C5\uFF0C\u8FD8\u662F\u62BC\u4E00\u76D8\u77FF\u8109\u8D4C\u5C40\uFF1F\u300D",
          en: '"Fengbei truly wakes after sundown! Gold sand from Jinhu Ridge and southern elixirs change hands beneath neon lanterns. Care for northern trade intel or a bullion wager?"'
        },
        loreNote: {
          "zh-TW": "\u5CF0\u5317\u591C\u5E02\u7DBF\u5EF6\u4E09\u91CC\uFF0C\u9435\u76AE\u9A0E\u6A13\u8207\u7D05\u71C8\u724C\u574A\u4E0B\u5546\u65C5\u96F2\u96C6\uFF0C\u62F3\u5E6B\u8B77\u9662\u8207\u9739\u9742\u5802\u706B\u85E5\u5546\u4E26\u80A9\u800C\u884C\u3002",
          "zh-CN": "\u5CF0\u5317\u591C\u5E02\u7EF5\u5EF6\u4E09\u91CC\uFF0C\u94C1\u76AE\u9A91\u697C\u4E0E\u7EA2\u706F\u724C\u574A\u4E0B\u5546\u65C5\u4E91\u96C6\uFF0C\u62F3\u5E2E\u62A4\u9662\u4E0E\u9739\u96F3\u5802\u706B\u836F\u5546\u5E76\u80A9\u800C\u884C\u3002",
          en: "Three miles of lantern-lit arcades where Fist Guild enforcers and Thunderbolt Hall powder merchants trade side by side."
        },
        choices: [
          {
            id: "fengbei_market_intel",
            label: {
              "zh-TW": "\u7D50\u4EA4\u591C\u5E02\u638C\u6AC3\uFF0C\u6253\u807D\u91D1\u74E0\u7926\u8108\u8207\u5317\u5CB8\u5546\u6A5F",
              "zh-CN": "\u7ED3\u4EA4\u591C\u5E02\u638C\u67DC\uFF0C\u6253\u542C\u91D1\u74E0\u77FF\u8109\u4E0E\u5317\u5CB8\u5546\u673A",
              en: "Network with the bazaar factor for Jinhu bullion leads"
            },
            resultText: {
              "zh-TW": "\u6797\u9435\u7B97\u905E\u4E0A\u4E00\u4EFD\u5BC6\u5BEB\u8239\u55AE\u8207 65 \u5169\u4EF2\u4ECB\u7D05\u5305\uFF1A\u300C\u628A\u5CF0\u5317\u91D1\u7802\u904B\u5F80\u91D1\u9F0E\u6216\u9ED1\u6F6E\uFF0C\u56DE\u7A0B\u62C9\u9806\u5929\u7384\u9435\u8207\u6708\u4EAC\u79D8\u91C0\uFF0C\u7A69\u8CFA\u4E0D\u8CE0\uFF01\u300D",
              "zh-CN": "\u6797\u94C1\u7B97\u9012\u4E0A\u4E00\u4EFD\u5BC6\u5199\u8239\u5355\u4E0E 65 \u4E24\u4EF2\u4ECB\u7EA2\u5305\uFF1A\u300C\u628A\u5CF0\u5317\u91D1\u7802\u8FD0\u5F80\u91D1\u9F0E\u6216\u9ED1\u6F6E\uFF0C\u56DE\u7A0B\u62C9\u987A\u5929\u7384\u94C1\u4E0E\u6708\u4EAC\u79D8\u917F\uFF0C\u7A33\u8D5A\u4E0D\u8D54\uFF01\u300D",
              en: 'Lin Tiesuan slips you a coded manifest and 65 taels finder\u2019s silver: "Run Fengbei gold sand to Jinding or Blacktide, then haul iron and sake home!"'
            },
            effect: "intel_gold",
            rewardGold: 65,
            rewardRenown: 10
          },
          {
            id: "fengbei_market_wager",
            label: {
              "zh-TW": "\u53C3\u8207\u591C\u5E02\u91D1\u7802\u6210\u8272\u76F2\u76D2\u7AF6\u6A19\uFF08\u62BC\u6CE8 45 \u5169\uFF09",
              "zh-CN": "\u53C2\u4E0E\u591C\u5E02\u91D1\u7802\u6210\u8272\u76F2\u76D2\u7ADE\u6807\uFF08\u62BC\u6CE8 45 \u4E24\uFF09",
              en: "Bid 45 taels in the Night-Market Gold-Sand Assay Wager"
            },
            resultText: {
              "zh-TW": "\u706B\u8A66\u958B\u7BB1\u91D1\u5149\u596A\u76EE\uFF01\u4F60\u6A19\u4E0B\u7684\u539F\u7926\u7ADF\u542B\u4E5D\u6210\u7D14\u91D1\uFF0C\u8F49\u624B\u6DE8\u8CFA 105 \u5169\uFF01",
              "zh-CN": "\u706B\u8BD5\u5F00\u7BB1\u91D1\u5149\u593A\u76EE\uFF01\u4F60\u6807\u4E0B\u7684\u539F\u77FF\u7ADF\u542B\u4E5D\u6210\u7EAF\u91D1\uFF0C\u8F6C\u624B\u51C0\u8D5A 105 \u4E24\uFF01",
              en: "The crucible gleams pure gold! Your blind ore lot assays at ninety percent purity, netting 105 taels!"
            },
            effect: "wager",
            costGold: 45,
            rewardGold: 105,
            rewardRenown: 14
          }
        ]
      },
      {
        id: "fengbei_assembly",
        type: "hall",
        name: {
          "zh-TW": "\u5CF0\u5317\u5546\u653F\u8B70\u4E8B\u5802",
          "zh-CN": "\u5CF0\u5317\u5546\u653F\u8BAE\u4E8B\u5802",
          en: "Fengbei Civic & Guild Assembly"
        },
        npcName: {
          "zh-TW": "\u5468\u93AE\u5357",
          "zh-CN": "\u5468\u9547\u5357",
          en: "Councilor Zhou Zhennan"
        },
        npcTitle: {
          "zh-TW": "\u5CF0\u5317\u5E02\u5546\u653F\u8B70\u9577",
          "zh-CN": "\u5CF0\u5317\u5E02\u5546\u653F\u8BAE\u957F",
          en: "Speaker of the Fengbei Port Assembly"
        },
        npcAvatar: "\u{1F3DB}\uFE0F",
        npcColor: "#3aa884",
        greeting: {
          "zh-TW": "\u300C\u9577\u5CF0\u6C11\u570B\u91CD\u5546\u4EA6\u91CD\u6B66\uFF0C\u5CF0\u5317\u6E2F\u96D6\u9B5A\u9F8D\u6DF7\u96DC\uFF0C\u8B70\u4E8B\u5802\u4ECD\u4FDD\u56DB\u6D77\u5546\u8239\u5E73\u5B89\u505C\u6CCA\u3002\u82E5\u5EA7\u8266\u53D7\u640D\uFF0C\u672C\u6E2F\u5B98\u4FEE\u968A\u53EF\u96A8\u6642\u6574\u88DC\u3002\u300D",
          "zh-CN": "\u300C\u957F\u5CF0\u6C11\u56FD\u91CD\u5546\u4EA6\u91CD\u6B66\uFF0C\u5CF0\u5317\u6E2F\u867D\u9C7C\u9F99\u6DF7\u6742\uFF0C\u8BAE\u4E8B\u5802\u4ECD\u4FDD\u56DB\u6D77\u5546\u8239\u5E73\u5B89\u505C\u6CCA\u3002\u82E5\u5EA7\u8230\u53D7\u635F\uFF0C\u672C\u6E2F\u5B98\u4FEE\u961F\u53EF\u968F\u65F6\u6574\u8865\u3002\u300D",
          en: '"Changfeng honors both commerce and martial grit. Whatever rivalries stir in Fengbei, the Assembly guarantees safe anchorage and swift dockyard repair."'
        },
        loreNote: {
          "zh-TW": "\u8B70\u4E8B\u5802\u9AD8\u61F8\u9577\u5CF0\u9752\u5FBD\uFF0C\u5354\u8ABF\u62F3\u5E6B\u78BC\u982D\u3001\u9739\u9742\u5802\u8ECD\u5DE5\u8207\u5317\u5883\u8239\u5862\uFF0C\u662F\u5CF0\u5317\u79E9\u5E8F\u7684\u6838\u5FC3\u3002",
          "zh-CN": "\u8BAE\u4E8B\u5802\u9AD8\u60AC\u957F\u5CF0\u9752\u5FBD\uFF0C\u534F\u8C03\u62F3\u5E2E\u7801\u5934\u3001\u9739\u96F3\u5802\u519B\u5DE5\u4E0E\u5317\u5883\u8239\u575E\uFF0C\u662F\u5CF0\u5317\u79E9\u5E8F\u7684\u6838\u5FC3\u3002",
          en: "Beneath the verdant emblem of Changfeng, the Assembly mediates between Fist Guild docks, Thunderbolt Hall workshops, and the northern shipyard."
        },
        choices: [
          {
            id: "fengbei_repair_service",
            label: {
              "zh-TW": "\u652F\u4ED8 20 \u5169\u59D4\u8A17\u5B98\u4FEE\u968A\u7DCA\u6025\u6574\u88DC\u5EA7\u8266\u4E26\u9818\u53D6\u9806\u98A8\u6D77\u5716",
              "zh-CN": "\u652F\u4ED8 20 \u4E24\u59D4\u6258\u5B98\u4FEE\u961F\u7D27\u6025\u6574\u8865\u5EA7\u8230\u5E76\u9886\u53D6\u987A\u98CE\u6D77\u56FE",
              en: "Pay 20 taels for Assembly rapid hull overhaul & tailwind charts"
            },
            resultText: {
              "zh-TW": "\u5CF0\u5317\u8239\u5862\u5DE5\u5320\u9023\u591C\u63DB\u677F\u586B\u7E2B\uFF0C\u5EA7\u8266\u7165\u7136\u4E00\u65B0\uFF0C\u4E26\u9644\u8D08\u4E00\u4EFD\u897F\u6D77\u5B63\u98A8\u5716\uFF01",
              "zh-CN": "\u5CF0\u5317\u8239\u575E\u5DE5\u5320\u8FDE\u591C\u6362\u677F\u586B\u7F1D\uFF0C\u5EA7\u8230\u7115\u7136\u4E00\u65B0\uFF0C\u5E76\u9644\u8D60\u4E00\u4EFD\u897F\u6D77\u5B63\u98CE\u56FE\uFF01",
              en: "Fengbei shipwrights caulk and re-plank your hull to 100% and hand you fresh monsoon charts!"
            },
            effect: "heal_blessing",
            costGold: 20,
            rewardRenown: 6
          },
          {
            id: "fengbei_lore_north",
            label: {
              "zh-TW": "\u8A62\u554F\u5CF0\u5317\u8207\u86C7\u86BA\u6E21\u7684\u6C5F\u6E56\u79D8\u8F9B",
              "zh-CN": "\u8BE2\u95EE\u5CF0\u5317\u4E0E\u86C7\u86BA\u6E21\u7684\u6C5F\u6E56\u79D8\u8F9B",
              en: "Ask about Fengbei\u2019s syndicates and Sheran Cove to the south"
            },
            resultText: {
              "zh-TW": "\u5468\u93AE\u5357\u58D3\u4F4E\u8072\u97F3\uFF1A\u300C\u6CBF\u9577\u5CF0\u6D77\u5CB8\u518D\u5F80\u5357\u884C\uFF0C\u4FBF\u662F\u96B1\u79D8\u7684\u3010\u86C7\u86BA\u6E21\u3011\u2014\u2014\u90A3\u5152\u7121\u6E21\u8239\u4EA6\u7121\u8239\u5862\uFF0C\u552F\u6709\u81EA\u99D5\u5FEB\u8239\u7684\u6C5F\u6E56\u5BA2\u624D\u80FD\u6084\u7136\u9760\u5CB8\u3002\u300D",
              "zh-CN": "\u5468\u9547\u5357\u538B\u4F4E\u58F0\u97F3\uFF1A\u300C\u6CBF\u957F\u5CF0\u6D77\u5CB8\u518D\u5F80\u5357\u884C\uFF0C\u4FBF\u662F\u9690\u79D8\u7684\u3010\u86C7\u86BA\u6E21\u3011\u2014\u2014\u90A3\u513F\u65E0\u6E21\u8239\u4EA6\u65E0\u8239\u575E\uFF0C\u552F\u6709\u81EA\u9A7E\u5FEB\u8239\u7684\u6C5F\u6E56\u5BA2\u624D\u80FD\u6084\u7136\u9760\u5CB8\u3002\u300D",
              en: 'Zhou Zhennan lowers his voice: "Sail south down the Changfeng coast to find Sheran Cove\u2014no ferries, no shipyards, a secret landing reachable only by one\u2019s own helm."'
            },
            effect: "lore",
            rewardRenown: 8
          }
        ]
      }
    ]
  },
  // 11) 銀渡鎮 — 順天王朝濱海名鎮
  {
    id: "silvercross",
    name: {
      "zh-TW": "\u9280\u6E21\u93AE",
      "zh-CN": "\u94F6\u6E21\u9547",
      en: "Silvercross Town"
    },
    kingdom: "shuntian",
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(29),
    z: gridToWorldZ(10),
    radius: 68,
    harborRadius: 260,
    height: 40,
    archStyle: "shuntian",
    isDiscoveryOnly: false,
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u9806\u5929\u5317\u5CB8\u6FF1\u6D77\u540D\u93AE\u30FB\u8700\u5C71\u5206\u58C7\u99D0\u5730\uFF0C\u5317\u4E0A\u9756\u5317\u524D\u7DDA\u7684\u88DC\u7D66\u8981\u6D25",
      "zh-CN": "\u987A\u5929\u5317\u5CB8\u6EE8\u6D77\u540D\u9547\u30FB\u8700\u5C71\u5206\u575B\u9A7B\u5730\uFF0C\u5317\u4E0A\u9756\u5317\u524D\u7EBF\u7684\u8865\u7ED9\u8981\u6D25",
      en: "Shuntian coastal starter town and Shushan branch sanctuary guarding the northern sea-lanes"
    },
    specialtyGoods: ["canal_rice", "silk_bolt", "kiln_porcelain"],
    demandGoods: ["sea_salt", "deep_elixir", "yukimi_wagashi", "gold_sand"],
    buildings: [
      {
        id: "silvercross_market",
        type: "market",
        name: {
          "zh-TW": "\u9280\u6E21\u6D77\u7522\u5E02\u96C6",
          "zh-CN": "\u94F6\u6E21\u6D77\u4EA7\u5E02\u96C6",
          en: "Silvercross Waterfront Bazaar"
        },
        npcName: {
          "zh-TW": "\u6C88\u6E05\u821F",
          "zh-CN": "\u6C88\u6E05\u821F",
          en: "Merchant Shen Qingzhou"
        },
        npcTitle: {
          "zh-TW": "\u9280\u6E21\u6E21\u53E3\u5927\u638C\u6AC3",
          "zh-CN": "\u94F6\u6E21\u6E21\u53E3\u5927\u638C\u67DC",
          en: "Harbor Steward of Silvercross Ferry"
        },
        npcAvatar: "\u26F5",
        npcColor: "#c98a3c",
        greeting: {
          "zh-TW": "\u300C\u6B61\u8FCE\u4F86\u5230\u9280\u6E21\u93AE\uFF01\u51E1\u6B32\u5317\u4E0A\u9756\u5317\u6E2F\u6297\u5996\u6216\u5357\u4E0B\u9752\u5DDE\u7D93\u5546\u7684\u8239\u9577\uFF0C\u7686\u5728\u6B64\u5099\u8DB3\u6F15\u7C73\u3001\u9326\u7DDE\u8207\u74F7\u5668\u3002\u4E14\u4F86\u770B\u770B\u4ECA\u65E5\u6E21\u53E3\u884C\u5E02\u5427\u3002\u300D",
          "zh-CN": "\u300C\u6B22\u8FCE\u6765\u5230\u94F6\u6E21\u9547\uFF01\u51E1\u6B32\u5317\u4E0A\u9756\u5317\u6E2F\u6297\u5996\u6216\u5357\u4E0B\u9752\u5DDE\u7ECF\u5546\u7684\u8239\u957F\uFF0C\u7686\u5728\u6B64\u5907\u8DB3\u6F15\u7C73\u3001\u9526\u7F0E\u4E0E\u74F7\u5668\u3002\u4E14\u6765\u770B\u770B\u4ECA\u65E5\u6E21\u53E3\u884C\u5E02\u5427\u3002\u300D",
          en: '"Welcome to Silvercross Town! Captains bound north for Jingbei or south for Qingzhou stock canal rice, silk, and kiln porcelain right here at our silver-tide piers."'
        },
        loreNote: {
          "zh-TW": "\u9280\u6E21\u93AE\u56E0\u6F6E\u6C50\u6620\u6708\u5982\u9280\u5E36\u800C\u5F97\u540D\uFF0C\u662F\u9806\u5929\u738B\u671D\u7121\u6578\u521D\u51FA\u8305\u5EEC\u7684\u528D\u5BA2\u8207\u5546\u65C5\u8E0F\u4E0A\u842C\u6D0B\u7684\u7B2C\u4E00\u7AD9\u3002",
          "zh-CN": "\u94F6\u6E21\u9547\u56E0\u6F6E\u6C50\u6620\u6708\u5982\u94F6\u5E26\u800C\u5F97\u540D\uFF0C\u662F\u987A\u5929\u738B\u671D\u65E0\u6570\u521D\u51FA\u8305\u5E90\u7684\u5251\u5BA2\u4E0E\u5546\u65C5\u8E0F\u4E0A\u4E07\u6D0B\u7684\u7B2C\u4E00\u7AD9\u3002",
          en: "Named for the moonlit silver tide across its shoals, Silvercross is where countless young Shuntian swordsmen and merchants first set sail."
        },
        choices: [
          {
            id: "silvercross_bazaar_intel",
            label: {
              "zh-TW": "\u5411\u6E21\u53E3\u638C\u6AC3\u8ACB\u76CA\u9806\u5929\u5317\u5CB8\u822A\u7DDA",
              "zh-CN": "\u5411\u6E21\u53E3\u638C\u67DC\u8BF7\u76CA\u987A\u5929\u5317\u5CB8\u822A\u7EBF",
              en: "Consult the harbor steward on northern Shuntian routes"
            },
            resultText: {
              "zh-TW": "\u6C88\u6E05\u821F\u7B11\u9053\uFF1A\u300C\u5317\u9762\u4FBF\u662F\u5317\u6E9F\u5BD2\u6DF5\u8207\u9756\u5317\u6E2F\uFF0C\u98A8\u6D6A\u5927\u3001\u5996\u8266\u591A\uFF1B\u5F9E\u9280\u6E21\u5E36\u4E0A\u6F15\u7C73\u5317\u4E0A\uFF0C\u6216\u5C07\u6D77\u9E7D\u3001\u9748\u85E5\u904B\u4F86\u6B64\u93AE\uFF0C\u7686\u6709\u8C50\u539A\u5229\u6F64\uFF01\u300D\u4E26\u8D08\u4F60 55 \u5169\u5F15\u6C34\u8336\u8CC7\u3002",
              "zh-CN": "\u6C88\u6E05\u821F\u7B11\u9053\uFF1A\u300C\u5317\u9762\u4FBF\u662F\u5317\u6E9F\u5BD2\u6E0A\u4E0E\u9756\u5317\u6E2F\uFF0C\u98CE\u6D6A\u5927\u3001\u5996\u8230\u591A\uFF1B\u4ECE\u94F6\u6E21\u5E26\u4E0A\u6F15\u7C73\u5317\u4E0A\uFF0C\u6216\u5C06\u6D77\u76D0\u3001\u7075\u836F\u8FD0\u6765\u6B64\u9547\uFF0C\u7686\u6709\u4E30\u539A\u5229\u6DA6\uFF01\u300D\u5E76\u8D60\u4F60 55 \u4E24\u5F15\u6C34\u8336\u8D44\u3002",
              en: 'Shen Qingzhou smiles: "North lies the Northern Abyss and Jingbei\u2014haul canal rice north or bring sea salt and elixirs here for handsome margins!" He gifts 55 taels pilotage stipend.'
            },
            effect: "intel_gold",
            rewardGold: 55,
            rewardRenown: 8
          },
          {
            id: "silvercross_bazaar_lore",
            label: {
              "zh-TW": "\u6253\u807D\u9280\u6E21\u93AE\u8207\u528D\u6F6E\u5CF6\u7684\u50B3\u8AAA",
              "zh-CN": "\u6253\u542C\u94F6\u6E21\u9547\u4E0E\u5251\u6F6E\u5C9B\u7684\u4F20\u8BF4",
              en: "Hear tales of Silvercross and the northern sea"
            },
            resultText: {
              "zh-TW": "\u6E21\u53E3\u8001\u6F01\u592B\u5A13\u5A13\u9053\u4F86\uFF1A\u300C\u54B1\u9280\u6E21\u93AE\u96D6\u5C0F\uFF0C\u537B\u662F\u8700\u5C71\u6D3E\u93AE\u5B88\u5317\u5CB8\u7684\u8033\u76EE\u3002\u6BCF\u9022\u5BD2\u9727\u5357\u4E0B\uFF0C\u5206\u58C7\u528D\u4FEE\u4FBF\u7ACB\u65BC\u7901\u77F3\u89C0\u6F6E\u79A6\u6575\u3002\u300D",
              "zh-CN": "\u6E21\u53E3\u8001\u6E14\u592B\u5A13\u5A13\u9053\u6765\uFF1A\u300C\u54B1\u94F6\u6E21\u9547\u867D\u5C0F\uFF0C\u5374\u662F\u8700\u5C71\u6D3E\u9547\u5B88\u5317\u5CB8\u7684\u8033\u76EE\u3002\u6BCF\u9022\u5BD2\u96FE\u5357\u4E0B\uFF0C\u5206\u575B\u5251\u4FEE\u4FBF\u7ACB\u4E8E\u7901\u77F3\u89C2\u6F6E\u5FA1\u654C\u3002\u300D",
              en: 'An old ferryman recounts: "Small though Silvercross may be, Shushan sword-adepts keep vigil from our sea cliffs whenever northern frost-mist rolls in."'
            },
            effect: "lore",
            rewardRenown: 5
          }
        ]
      },
      {
        id: "silvercross_shushan",
        type: "sect",
        name: {
          "zh-TW": "\u8700\u5C71\u6D3E\u9280\u6E21\u5206\u58C7",
          "zh-CN": "\u8700\u5C71\u6D3E\u94F6\u6E21\u5206\u575B",
          en: "Shushan Sect \u2014 Silvercross Sanctuary"
        },
        sectName: {
          "zh-TW": "\u8700\u5C71\u6D3E",
          "zh-CN": "\u8700\u5C71\u6D3E",
          en: "Shushan Sword Sect"
        },
        npcName: {
          "zh-TW": "\u51CC\u96F2\u5B50",
          "zh-CN": "\u51CC\u4E91\u5B50",
          en: "Elder Lingyunzi"
        },
        npcTitle: {
          "zh-TW": "\u8700\u5C71\u9280\u6E21\u5206\u58C7\u58C7\u4E3B",
          "zh-CN": "\u8700\u5C71\u94F6\u6E21\u5206\u575B\u575B\u4E3B",
          en: "Sanctuary Master of Shushan Silvercross"
        },
        npcAvatar: "\u2694\uFE0F",
        npcColor: "#4da6ff",
        greeting: {
          "zh-TW": "\u300C\u9053\u53CB\u4E58\u98A8\u800C\u4F86\uFF0C\u528D\u610F\u6E05\u6B63\u3002\u6B64\u5730\u4E43\u8700\u5C71\u6D3E\u6FF1\u6D77\u5206\u58C7\uFF0C\u5C08\u53F8\u5DE1\u5BDF\u5317\u6E9F\u5996\u6C23\u3002\u82E5\u9858\u9664\u5996\u885B\u9053\uFF0C\u8CA7\u9053\u9858\u6388\u300A\u5FA1\u528D\u96F7\u8A23\u300B\u6216\u4EE5\u9748\u6C23\u8B77\u8239\u3002\u300D",
          "zh-CN": "\u300C\u9053\u53CB\u4E58\u98CE\u800C\u6765\uFF0C\u5251\u610F\u6E05\u6B63\u3002\u6B64\u5730\u4E43\u8700\u5C71\u6D3E\u6EE8\u6D77\u5206\u575B\uFF0C\u4E13\u53F8\u5DE1\u5BDF\u5317\u6E9F\u5996\u6C14\u3002\u82E5\u613F\u9664\u5996\u536B\u9053\uFF0C\u8D2B\u9053\u613F\u6388\u300A\u5FA1\u5251\u96F7\u8BC0\u300B\u6216\u4EE5\u7075\u6C14\u62A4\u8239\u3002\u300D",
          en: '"Well met, captain. This coastal sanctuary watches the northern waters for demon incursion. Should you pledge to defend the sea-lanes, I can impart Thunderblade Sword-Array or mend your vessel."'
        },
        loreNote: {
          "zh-TW": "\u5206\u58C7\u5EFA\u65BC\u9280\u6E21\u5317\u5D16\u9752\u677E\u4E4B\u9593\uFF0C\u528D\u6C23\u9577\u8679\u65E5\u591C\u61F8\u65BC\u6D77\u9762\uFF0C\u5B88\u8B77\u5F80\u4F86\u9806\u5929\u8207\u9756\u5317\u7684\u5546\u821F\u3002",
          "zh-CN": "\u5206\u575B\u5EFA\u4E8E\u94F6\u6E21\u5317\u5D16\u9752\u677E\u4E4B\u95F4\uFF0C\u5251\u6C14\u957F\u8679\u65E5\u591C\u60AC\u4E8E\u6D77\u9762\uFF0C\u5B88\u62A4\u5F80\u6765\u987A\u5929\u4E0E\u9756\u5317\u7684\u5546\u821F\u3002",
          en: "Perched among sea pines above Silvercross cliffs, its sword-beacon watches over merchant vessels plying the Shuntian\u2013Jingbei lane."
        },
        choices: [
          {
            id: "silvercross_learn_thunder",
            label: {
              "zh-TW": "\u5949\u4E0A 120 \u5169\u656C\u9999\u9280\u6C42\u6388\u8700\u5C71\u300A\u5FA1\u528D\u96F7\u8A23\u300B",
              "zh-CN": "\u5949\u4E0A 120 \u4E24\u656C\u9999\u94F6\u6C42\u6388\u8700\u5C71\u300A\u5FA1\u5251\u96F7\u8BC0\u300B",
              en: "Offer 120 taels incense silver to learn Shushan Thunderblade"
            },
            resultText: {
              "zh-TW": "\u51CC\u96F2\u5B50\u6307\u528D\u5F15\u96F7\uFF0C\u4E00\u9053\u9752\u7D2B\u528D\u8679\u6C92\u5165\u4F60\u4E39\u7530\uFF1A\u300C\u5584\u54C9\uFF01\u4EE5\u6B64\u96F7\u528D\u65AC\u5996\u7834\u6D6A\uFF0C\u83AB\u8CA0\u4FE0\u7FA9\u521D\u5FC3\uFF01\u300D",
              "zh-CN": "\u51CC\u4E91\u5B50\u6307\u5251\u5F15\u96F7\uFF0C\u4E00\u9053\u9752\u7D2B\u5251\u8679\u6CA1\u5165\u4F60\u4E39\u7530\uFF1A\u300C\u5584\u54C9\uFF01\u4EE5\u6B64\u96F7\u5251\u65A9\u5996\u7834\u6D6A\uFF0C\u83AB\u8D1F\u4FA0\u4E49\u521D\u5FC3\uFF01\u300D",
              en: 'Elder Lingyunzi draws lightning into his blade-salute: "Wield the Thunderblade to smite demon warships and guard the innocent!"'
            },
            effect: "learn_skill",
            skillId: "shushan_thunder",
            costGold: 120
          },
          {
            id: "silvercross_sword_blessing",
            label: {
              "zh-TW": "\u5949 20 \u5169\u9748\u9999\u8ACB\u5206\u58C7\u4EE5\u528D\u6C23\u8B77\u8239\u4E26\u8CDC\u9806\u98A8",
              "zh-CN": "\u5949 20 \u4E24\u7075\u9999\u8BF7\u5206\u575B\u4EE5\u5251\u6C14\u62A4\u8239\u5E76\u8D50\u987A\u98CE",
              en: "Offer 20 taels for Shushan hull restoration & fair-wind talisman"
            },
            resultText: {
              "zh-TW": "\u6E05\u8D8A\u528D\u9CF4\u7E5E\u8239\u4E09\u531D\uFF0C\u8239\u9AD4\u88C2\u75D5\u76E1\u6578\u4FEE\u5FA9\uFF0C\u5E06\u9762\u9F13\u6EFF\u9748\u98A8\uFF01",
              "zh-CN": "\u6E05\u8D8A\u5251\u9E23\u7ED5\u8239\u4E09\u531D\uFF0C\u8239\u4F53\u88C2\u75D5\u5C3D\u6570\u4FEE\u590D\uFF0C\u5E06\u9762\u9F13\u6EE1\u7075\u98CE\uFF01",
              en: "Resonant sword-qi circles your hull, sealing every breach and filling your sails with spirit wind!"
            },
            effect: "heal_blessing",
            costGold: 20,
            rewardRenown: 6
          }
        ]
      }
    ]
  },
  // 12) 蛇蚺渡 — 長峰民國東岸秘密漁渡
  {
    id: "sheran",
    name: {
      "zh-TW": "\u86C7\u86BA\u6E21",
      "zh-CN": "\u86C7\u86BA\u6E21",
      en: "Sheran Cove"
    },
    kingdom: "changfeng",
    kingdomName: KINGDOM_NAMES.changfeng,
    x: gridToWorldX(9),
    z: gridToWorldZ(40),
    radius: 56,
    harborRadius: 220,
    height: 36,
    archStyle: "yingqian",
    isDiscoveryOnly: true,
    isSafeHarbor: true,
    tagline: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u6771\u5CB8\u79D8\u5BC6\u6F01\u6E21\u30FB\u7121\u6E21\u8239\u4EA6\u7121\u8239\u5862\uFF0C\u552F\u81EA\u99D5\u8239\u96BB\u53EF\u6CCA\u6B64\u79D8\u6E21",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u4E1C\u5CB8\u79D8\u5BC6\u6E14\u6E21\u30FB\u65E0\u6E21\u8239\u4EA6\u65E0\u8239\u575E\uFF0C\u552F\u81EA\u9A7E\u8239\u53EA\u53EF\u6CCA\u6B64\u79D8\u6E21",
      en: "Secret eastern Changfeng fishing cove\u2014no ferries and no shipyard, reachable only by self-sailed vessels"
    },
    discoveryText: {
      "zh-TW": "\u767C\u73FE\u9577\u5CF0\u79D8\u5883\u3010\u86C7\u86BA\u6E21\u3011\uFF01\u6B64\u8655\u7121\u6E21\u8239\u4EA6\u7121\u8239\u5862\uFF0C\u552F\u81EA\u99D5\u8239\u96BB\u53EF\u6CCA\u6B64\u79D8\u6E21\uFF0C\u7372\u8CDE\u9280 130 \u5169\u3001\u8072\u671B +35\uFF01",
      "zh-CN": "\u53D1\u73B0\u957F\u5CF0\u79D8\u5883\u3010\u86C7\u86BA\u6E21\u3011\uFF01\u6B64\u5904\u65E0\u6E21\u8239\u4EA6\u65E0\u8239\u575E\uFF0C\u552F\u81EA\u9A7E\u8239\u53EA\u53EF\u6CCA\u6B64\u79D8\u6E21\uFF0C\u83B7\u8D4F\u94F6 130 \u4E24\u3001\u58F0\u671B +35\uFF01",
      en: "Charted secret Changfeng landing [Sheran Cove]! With no ferries or shipyards, only self-piloted captains find safe shelter here: +130 taels, +35 Renown!"
    },
    discoveryGold: 130,
    discoveryRenown: 35,
    specialtyGoods: [],
    demandGoods: [],
    buildings: []
  }
];
var PORT_BY_ID = Object.fromEntries(
  PORTS.map((port2) => [port2.id, port2])
);
var WHIRLPOOLS = [
  {
    id: "duanhun_north",
    name: {
      "zh-TW": "\u65B7\u9B42\u6C34\u9053\u30FB\u5317\u6F29",
      "zh-CN": "\u65AD\u9B42\u6C34\u9053\u30FB\u5317\u6F29",
      en: "Soul-Severing Strait \u2014 North Maelstrom"
    },
    x: gridToWorldX(19),
    z: gridToWorldZ(24),
    radius: 290,
    strength: 34
  },
  {
    id: "duanhun_south",
    name: {
      "zh-TW": "\u65B7\u9B42\u6C34\u9053\u30FB\u5357\u6E26",
      "zh-CN": "\u65AD\u9B42\u6C34\u9053\u30FB\u5357\u6DA1",
      en: "Soul-Severing Strait \u2014 South Vortex"
    },
    x: gridToWorldX(17),
    z: gridToWorldZ(29),
    radius: 275,
    strength: 32
  },
  {
    id: "heichao_reef",
    name: {
      "zh-TW": "\u9ED1\u6F6E\u6697\u6F29",
      "zh-CN": "\u9ED1\u6F6E\u6697\u6F29",
      en: "Blacktide Reef Whirlpool"
    },
    x: gridToWorldX(25),
    z: gridToWorldZ(34),
    radius: 260,
    strength: 30
  },
  {
    id: "beiming_maels",
    name: {
      "zh-TW": "\u5317\u6E9F\u5BD2\u6DF5\u5927\u6F29",
      "zh-CN": "\u5317\u6E9F\u5BD2\u6E0A\u5927\u6F29",
      en: "Northern Abyss Maelstrom"
    },
    x: gridToWorldX(32),
    z: gridToWorldZ(10),
    radius: 310,
    strength: 36
  }
];
var QUESTS = [
  {
    id: "q_salt_qingzhou",
    kind: "trade",
    title: {
      "zh-TW": "\u91D1\u9F0E\u6D77\u9E7D\u8F38\u5F80\u9752\u5DDE",
      "zh-CN": "\u91D1\u9F0E\u6D77\u76D0\u8F93\u5F80\u9752\u5DDE",
      en: "Jinding Sea Salt for Qingzhou"
    },
    desc: {
      "zh-TW": "\u81EA\u91D1\u9F0E\u5CF6\u63A1\u8CB7\u7CBE\u88FD\u6D77\u9E7D\uFF0C\u904B\u62B5\u9806\u5929\u3010\u9752\u5DDE\u57CE\u3011\u5E02\u8236\u53F8\u552E\u51FA\u81F3\u5C11 4 \u7BB1\uFF0C\u4EE5\u89E3\u6C5F\u5357\u9E7D\u8352\u3002",
      "zh-CN": "\u81EA\u91D1\u9F0E\u5C9B\u91C7\u4E70\u7CBE\u5236\u6D77\u76D0\uFF0C\u8FD0\u62B5\u987A\u5929\u3010\u9752\u5DDE\u57CE\u3011\u5E02\u8236\u53F8\u552E\u51FA\u81F3\u5C11 4 \u7BB1\uFF0C\u4EE5\u89E3\u6C5F\u5357\u76D0\u8352\u3002",
      en: "Purchase Refined Sea Salt and sell 4 crates at Qingzhou City in the east to supply Shuntian granaries."
    },
    originPortId: "jinding",
    targetPortId: "qingzhou",
    goodId: "sea_salt",
    goodQty: 4,
    rewardGold: 180,
    rewardRenown: 25
  },
  {
    id: "q_silk_jinding",
    kind: "trade",
    title: {
      "zh-TW": "\u9806\u5929\u9326\u7DDE\u904B\u92B7\u91D1\u9F0E",
      "zh-CN": "\u987A\u5929\u9526\u7F0E\u8FD0\u9500\u91D1\u9F0E",
      en: "Shuntian Silk Bolts to Jinding"
    },
    desc: {
      "zh-TW": "\u5C07\u9806\u5929\u7E54\u9020\u7684\u9326\u7DDE\u5E03\u5339\u904B\u56DE\u5546\u696D\u5171\u548C\u3010\u91D1\u9F0E\u5CF6\u3011\u552E\u51FA 4 \u7BB1\uFF0C\u8CFA\u53D6\u8C50\u539A\u7D72\u9280\u532F\u5DEE\u3002",
      "zh-CN": "\u5C06\u987A\u5929\u7EC7\u9020\u7684\u9526\u7F0E\u5E03\u5339\u8FD0\u56DE\u5546\u4E1A\u5171\u548C\u3010\u91D1\u9F0E\u5C9B\u3011\u552E\u51FA 4 \u7BB1\uFF0C\u8D5A\u53D6\u4E30\u539A\u4E1D\u94F6\u6C47\u5DEE\u3002",
      en: "Transport and sell 4 Silk Brocade Bolts at Jinding Island\u2019s Grand Counting House."
    },
    originPortId: "qingzhou",
    targetPortId: "jinding",
    goodId: "silk_bolt",
    goodQty: 4,
    rewardGold: 240,
    rewardRenown: 30
  },
  {
    id: "q_sake_chunyu",
    kind: "trade",
    title: {
      "zh-TW": "\u82B1\u971E\u79D8\u91C0\u5357\u4E0B\u6625\u96E8",
      "zh-CN": "\u82B1\u971E\u79D8\u917F\u5357\u4E0B\u6625\u96E8",
      en: "Hanakasumi Sake South to Chunyu"
    },
    desc: {
      "zh-TW": "\u81EA\u6708\u4EAC\u8F09\u904B\u82B1\u971E\u79D8\u91C0\u7E31\u8CAB\u897F\u6D77\uFF0C\u9001\u9054\u9577\u5CF0\u6C11\u570B\u3010\u6625\u96E8\u57CE\u3011\u552E\u51FA 4 \u7BB1\uFF0C\u4F9B\u6D0B\u884C\u76DB\u5BB4\u4E4B\u9700\u3002",
      "zh-CN": "\u81EA\u6708\u4EAC\u8F7D\u8FD0\u82B1\u971E\u79D8\u917F\u7EB5\u8D2F\u897F\u6D77\uFF0C\u9001\u8FBE\u957F\u5CF0\u6C11\u56FD\u3010\u6625\u96E8\u57CE\u3011\u552E\u51FA 4 \u7BB1\uFF0C\u4F9B\u6D0B\u884C\u76DB\u5BB4\u4E4B\u9700\u3002",
      en: "Sail south from Tsukikyo and sell 4 crates of Hanakasumi Blossom Sake at Chunyu City."
    },
    originPortId: "tsukikyo",
    targetPortId: "chunyu",
    goodId: "hanakasumi_sake",
    goodQty: 4,
    rewardGold: 250,
    rewardRenown: 32
  },
  {
    id: "q_iron_jingbei",
    kind: "trade",
    title: {
      "zh-TW": "\u91DC\u5C71\u7384\u9435\u99B3\u63F4\u9756\u5317",
      "zh-CN": "\u91DC\u5C71\u7384\u94C1\u9A70\u63F4\u9756\u5317",
      en: "Fushan Black Iron for Jingbei Fortress"
    },
    desc: {
      "zh-TW": "\u81EA\u9F8D\u5317\u57CE\u88DD\u8F09\u91DC\u5C71\u7384\u9435\uFF0C\u885D\u7834\u5317\u6F29\u98A8\u6D6A\u904B\u62B5\u3010\u9756\u5317\u6E2F\u3011\u552E\u51FA 3 \u7BB1\uFF0C\u652F\u63F4\u93AE\u5996\u53F8\u9444\u7832\u4FEE\u57CE\u3002",
      "zh-CN": "\u81EA\u9F99\u5317\u57CE\u88C5\u8F7D\u91DC\u5C71\u7384\u94C1\uFF0C\u51B2\u7834\u5317\u6F29\u98CE\u6D6A\u8FD0\u62B5\u3010\u9756\u5317\u6E2F\u3011\u552E\u51FA 3 \u7BB1\uFF0C\u652F\u63F4\u9547\u5996\u53F8\u94F8\u70AE\u4FEE\u57CE\u3002",
      en: "Deliver and sell 3 crates of Fushan Black Iron to Jingbei Fortress Port on the northern front."
    },
    originPortId: "longbei",
    targetPortId: "jingbei",
    goodId: "fushan_iron",
    goodQty: 3,
    rewardGold: 280,
    rewardRenown: 40
  },
  {
    id: "q_pirate_hunt",
    kind: "bounty",
    title: {
      "zh-TW": "\u6E05\u527F\u9ED1\u6F6E\u52AB\u63A0\u8239",
      "zh-CN": "\u6E05\u527F\u9ED1\u6F6E\u52AB\u63A0\u8239",
      en: "Cull the Blacktide Raiders"
    },
    desc: {
      "zh-TW": "\u91D1\u9F0E\u842C\u5546\u7E3D\u68E7\u61F8\u8CDE\uFF1A\u65BC\u842C\u6D0B\u5916\u6D77\u64CA\u6C89 2 \u8258\u6A6B\u884C\u5546\u8DEF\u7684\u6D77\u76DC\u8239\uFF0C\u4EE5\u4FDD\u822A\u9053\u66A2\u901A\u3002",
      "zh-CN": "\u91D1\u9F0E\u4E07\u5546\u603B\u6808\u60AC\u8D4F\uFF1A\u4E8E\u4E07\u6D0B\u5916\u6D77\u51FB\u6C89 2 \u8258\u6A2A\u884C\u5546\u8DEF\u7684\u6D77\u76D7\u8239\uFF0C\u4EE5\u4FDD\u822A\u9053\u7545\u901A\u3002",
      en: "Counting-House Bounty: Sink 2 Pirate vessels preying upon Myriad Sea trade lanes."
    },
    originPortId: "jinding",
    targetShipKind: "pirate",
    targetCount: 2,
    rewardGold: 260,
    rewardRenown: 45
  },
  {
    id: "q_demon_hunt",
    kind: "bounty",
    title: {
      "zh-TW": "\u5317\u6E9F\u93AE\u5996\u8ECD\u4EE4",
      "zh-CN": "\u5317\u6E9F\u9547\u5996\u519B\u4EE4",
      en: "Northern Demon-Quelling Writ"
    },
    desc: {
      "zh-TW": "\u93AE\u5996\u53F8\u97D3\u5CB3\u5927\u90FD\u7763\u8ECD\u4EE4\uFF1A\u5317\u4E0A\u5BD2\u6D77\u64CA\u6C89 2 \u8258\u4E03\u5C3E\u5996\u72D0\u9EBE\u4E0B\u7684\u5BD2\u5317\u5996\u8266\uFF0C\u63DA\u56DB\u570B\u806F\u9632\u8ECD\u5A01\uFF01",
      "zh-CN": "\u9547\u5996\u53F8\u97E9\u5CB3\u5927\u90FD\u7763\u519B\u4EE4\uFF1A\u5317\u4E0A\u5BD2\u6D77\u51FB\u6C89 2 \u8258\u4E03\u5C3E\u5996\u72D0\u9EBE\u4E0B\u7684\u5BD2\u5317\u5996\u8230\uFF0C\u626C\u56DB\u56FD\u8054\u9632\u519B\u5A01\uFF01",
      en: "Marshal Han Yue\u2019s Writ: Sail into northern waters and sink 2 Northern Demon Ships."
    },
    originPortId: "jingbei",
    targetShipKind: "demon",
    targetCount: 2,
    rewardGold: 380,
    rewardRenown: 65
  },
  {
    id: "q_discover_jianchao",
    kind: "discovery",
    title: {
      "zh-TW": "\u5C0B\u8A2A\u528D\u6F6E\u5B64\u5DBC",
      "zh-CN": "\u5BFB\u8BBF\u5251\u6F6E\u5B64\u5C7F",
      en: "Chart Sword-Tide Isle"
    },
    desc: {
      "zh-TW": "\u53D7\u8700\u5C71\u528D\u5EEC\u6240\u8A17\uFF0C\u63DA\u5E06\u524D\u5F80\u6771\u5357\u5916\u6D77\u63A2\u52D8\u50B3\u8AAA\u4E2D\u767E\u528D\u9F4A\u9CF4\u7684\u3010\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09\u3011\u4E26\u7E6A\u5165\u6D77\u5716\u3002",
      "zh-CN": "\u53D7\u8700\u5C71\u5251\u5E90\u6240\u6258\uFF0C\u626C\u5E06\u524D\u5F80\u4E1C\u5357\u5916\u6D77\u63A2\u52D8\u4F20\u8BF4\u4E2D\u767E\u5251\u9F50\u9E23\u7684\u3010\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09\u3011\u5E76\u7ED8\u5165\u6D77\u56FE\u3002",
      en: "Sail to the southeastern sea and chart the legendary singing blades of Sword-Tide Isle (Osprey Islet)."
    },
    originPortId: "qingzhou",
    targetPortId: "jianchao",
    rewardGold: 210,
    rewardRenown: 40
  },
  {
    id: "q_discover_yingqian",
    kind: "discovery",
    title: {
      "zh-TW": "\u63A2\u52D8\u5F71\u9322\u8FF7\u5CF6",
      "zh-CN": "\u63A2\u52D8\u5F71\u94B1\u8FF7\u5C9B",
      en: "Survey Shadow-Coin Isle"
    },
    desc: {
      "zh-TW": "\u5FAA\u8CA1\u795E\u6A13\u53E4\u5377\u7DDA\u7D22\uFF0C\u524D\u5F80\u91D1\u9F0E\u5CF6\u897F\u5317\u8FF7\u9727\u6D77\u57DF\u5C0B\u8993\u820A\u671D\u85CF\u5BF6\u79D8\u5883\u3010\u5F71\u9322\u5CF6\u3011\u3002",
      "zh-CN": "\u5FAA\u8D22\u795E\u697C\u53E4\u5377\u7EBF\u7D22\uFF0C\u524D\u5F80\u91D1\u9F0E\u5C9B\u897F\u5317\u8FF7\u96FE\u6D77\u57DF\u5BFB\u89C5\u65E7\u671D\u85CF\u5B9D\u79D8\u5883\u3010\u5F71\u94B1\u5C9B\u3011\u3002",
      en: "Follow ancient Tower of Wealth scrolls northwest of Jinding to locate and chart Shadow-Coin Isle."
    },
    originPortId: "jinding",
    targetPortId: "yingqian",
    rewardGold: 190,
    rewardRenown: 35
  }
];
var QUEST_BY_ID = Object.fromEntries(
  QUESTS.map((quest) => [quest.id, quest])
);
var CANON_AI_FLEET = [
  // 4 Merchant Convoys
  {
    id: "ai_1",
    name: "\u9806\u5929\u6F15\u904B\u798F\u8239",
    nameI18n: {
      "zh-TW": "\u9806\u5929\u6F15\u904B\u798F\u8239",
      "zh-CN": "\u987A\u5929\u6F15\u8FD0\u798F\u8239",
      en: "Shuntian Grain Junk"
    },
    kind: "merchant",
    shipClass: "junk",
    kingdom: "shuntian",
    color: "#c98a3c",
    homeX: gridToWorldX(35),
    homeZ: gridToWorldZ(18),
    patrolRadius: 1350
  },
  {
    id: "ai_2",
    name: "\u91D1\u9F0E\u901A\u795E\u5546\u8239",
    nameI18n: {
      "zh-TW": "\u91D1\u9F0E\u901A\u795E\u5546\u8239",
      "zh-CN": "\u91D1\u9F0E\u901A\u795E\u5546\u8239",
      en: "Jinding Republic Trader"
    },
    kind: "merchant",
    shipClass: "junk",
    kingdom: "republic",
    color: "#d9a72e",
    homeX: gridToWorldX(34),
    homeZ: gridToWorldZ(29),
    patrolRadius: 1300
  },
  {
    id: "ai_3",
    name: "\u6708\u51FA\u8FF4\u8239",
    nameI18n: {
      "zh-TW": "\u6708\u51FA\u8FF4\u8239",
      "zh-CN": "\u6708\u51FA\u56DE\u8239",
      en: "Moonrise Kaisen Trader"
    },
    kind: "merchant",
    shipClass: "sloop",
    kingdom: "moonrise",
    color: "#7c5cbf",
    homeX: gridToWorldX(16),
    homeZ: gridToWorldZ(14),
    patrolRadius: 1400
  },
  {
    id: "ai_4",
    name: "\u9577\u5CF0\u6D0B\u884C\u8239",
    nameI18n: {
      "zh-TW": "\u9577\u5CF0\u6D0B\u884C\u8239",
      "zh-CN": "\u957F\u5CF0\u6D0B\u884C\u8239",
      en: "Changfeng Guild Packet"
    },
    kind: "merchant",
    shipClass: "sloop",
    kingdom: "changfeng",
    color: "#2e8b6e",
    homeX: gridToWorldX(15),
    homeZ: gridToWorldZ(38),
    patrolRadius: 1400
  },
  // 2 Pirate Raiders
  {
    id: "ai_5",
    name: "\u9ED1\u6F6E\u300C\u65B7\u6845\u300D\u8CFD\u514B",
    nameI18n: {
      "zh-TW": "\u9ED1\u6F6E\u300C\u65B7\u6845\u300D\u8CFD\u514B",
      "zh-CN": "\u9ED1\u6F6E\u300C\u65AD\u6845\u300D\u8D5B\u514B",
      en: 'Blacktide "Broken-Mast" Zack'
    },
    kind: "pirate",
    shipClass: "sloop",
    kingdom: "outlaw",
    color: "#2e343c",
    homeX: gridToWorldX(21),
    homeZ: gridToWorldZ(35),
    patrolRadius: 1200
  },
  {
    id: "ai_6",
    name: "\u8D64\u6F6E\u300C\u8D64\u9B3C\u300D\u5091\u68EE",
    nameI18n: {
      "zh-TW": "\u8D64\u6F6E\u300C\u8D64\u9B3C\u300D\u5091\u68EE",
      "zh-CN": "\u8D64\u6F6E\u300C\u8D64\u9B3C\u300D\u6770\u68EE",
      en: 'Redtide "Crimson Oni" Jason'
    },
    kind: "pirate",
    shipClass: "junk",
    kingdom: "outlaw",
    color: "#b8292f",
    homeX: gridToWorldX(28),
    homeZ: gridToWorldZ(35),
    patrolRadius: 1300
  },
  // 2 Northern Demon Warships (北溟妖艦)
  {
    id: "ai_7",
    name: "\u5BD2\u5317\u4E03\u5C3E\u5996\u8266\u30FB\u7384\u72D0",
    nameI18n: {
      "zh-TW": "\u5BD2\u5317\u4E03\u5C3E\u5996\u8266\u30FB\u7384\u72D0",
      "zh-CN": "\u5BD2\u5317\u4E03\u5C3E\u5996\u8230\u30FB\u7384\u72D0",
      en: "Seven-Tailed Demon Ironclad \u2014 Xuanhu"
    },
    kind: "demon",
    shipClass: "ironclad",
    kingdom: "outlaw",
    color: "#4ef2d2",
    homeX: gridToWorldX(30),
    homeZ: gridToWorldZ(8),
    patrolRadius: 1050
  },
  {
    id: "ai_8",
    name: "\u5BD2\u5317\u51A5\u9AA8\u5996\u8239\u30FB\u9B3C\u54ED",
    nameI18n: {
      "zh-TW": "\u5BD2\u5317\u51A5\u9AA8\u5996\u8239\u30FB\u9B3C\u54ED",
      "zh-CN": "\u5BD2\u5317\u51A5\u9AA8\u5996\u8239\u30FB\u9B3C\u54ED",
      en: "Nether-Bone Demon Ship \u2014 Guiku"
    },
    kind: "demon",
    shipClass: "junk",
    kingdom: "outlaw",
    color: "#7a49ff",
    homeX: gridToWorldX(22),
    homeZ: gridToWorldZ(8),
    patrolRadius: 1050
  }
];
var STORY_CHAINS = [
  {
    id: "shushan_blade",
    kingdom: "shuntian",
    title: {
      "zh-TW": "\u300A\u528D\u6F6E\u9CF4\u6DF5\u30FB\u8700\u5C71\u554F\u528D\u9304\u300B",
      "zh-CN": "\u300A\u5251\u6F6E\u9E23\u6E0A\u30FB\u8700\u5C71\u95EE\u5251\u5F55\u300B",
      en: "Chronicle of Singing Blades \u2014 Mount Shu"
    },
    subtitle: {
      "zh-TW": "\u5FAA\u9806\u5929\u5317\u5CB8\u9280\u6E21\u5206\u58C7\u4E4B\u8A17\uFF0C\u6A6B\u8D8A\u528D\u6F6E\u5B64\u5DBC\uFF0C\u63ED\u958B\u8700\u5C71\u528D\u8108\u8207\u6DF1\u6D77\u9748\u6F6E\u4E4B\u79D8\u3002",
      "zh-CN": "\u5FAA\u987A\u5929\u5317\u5CB8\u94F6\u6E21\u5206\u575B\u4E4B\u6258\uFF0C\u6A2A\u8D8A\u5251\u6F6E\u5B64\u5C7F\uFF0C\u63ED\u5F00\u8700\u5C71\u5251\u8109\u4E0E\u6DF1\u6D77\u7075\u6F6E\u4E4B\u79D8\u3002",
      en: "Answer the Silvercross Sanctuary summons, chart Sword-Tide Isle, and deliver the sword-resonance scroll to Qingzhou."
    },
    chapters: [
      {
        title: {
          "zh-TW": "\u7B2C\u4E00\u5377\uFF1A\u9280\u6E21\u554F\u528D",
          "zh-CN": "\u7B2C\u4E00\u5377\uFF1A\u94F6\u6E21\u95EE\u5251",
          en: "Chapter I: Vigil at Silvercross"
        },
        narrative: {
          "zh-TW": "\u9280\u6E21\u93AE\u5D16\u9802\u7684\u8700\u5C71\u5206\u58C7\u9577\u8001\u51CC\u96F2\u5B50\u5BDF\u89BA\u6771\u5357\u9748\u6F6E\u7570\u52D5\uFF0C\u8A17\u4F60\u5E36\u8D70\u4E00\u679A\u300C\u9752\u971C\u528D\u7B26\u300D\uFF0C\u67E5\u9A57\u6D77\u6F6E\u4E2D\u8FF4\u76EA\u7684\u53E4\u528D\u5171\u9CF4\u3002",
          "zh-CN": "\u94F6\u6E21\u9547\u5D16\u9876\u7684\u8700\u5C71\u5206\u575B\u957F\u8001\u51CC\u4E91\u5B50\u5BDF\u89C9\u4E1C\u5357\u7075\u6F6E\u5F02\u52A8\uFF0C\u6258\u4F60\u5E26\u8D70\u4E00\u679A\u300C\u9752\u971C\u5251\u7B26\u300D\uFF0C\u67E5\u9A8C\u6D77\u6F6E\u4E2D\u56DE\u8361\u7684\u53E4\u5251\u5171\u9E23\u3002",
          en: "Elder Lingyunzi at the Silvercross Sanctuary senses an arcane tremor in the southeastern tide and entrusts you with a Frost-Jade Sword Talisman."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u9806\u5929\u3010\u9280\u6E21\u93AE\u3011\u4E26\u5411\u8700\u5C71\u5206\u58C7\u9818\u53D6\u9752\u971C\u528D\u7B26",
          "zh-CN": "\u6CCA\u9760\u987A\u5929\u3010\u94F6\u6E21\u9547\u3011\u5E76\u5411\u8700\u5C71\u5206\u575B\u9886\u53D6\u9752\u971C\u5251\u7B26",
          en: "Dock at Silvercross Town to receive the Shushan Sword Talisman"
        },
        targetPortId: "silvercross",
        rewardGold: 140,
        rewardRep: 10,
        rewardNotoriety: 10
      },
      {
        title: {
          "zh-TW": "\u7B2C\u4E8C\u5377\uFF1A\u9D9A\u5DBC\u807D\u6F6E",
          "zh-CN": "\u7B2C\u4E8C\u5377\uFF1A\u9E57\u5C7F\u542C\u6F6E",
          en: "Chapter II: Echoes of Osprey Islet"
        },
        narrative: {
          "zh-TW": "\u62B5\u8FD1\u50B3\u8AAA\u4E2D\u7684\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09\uFF0C\u9752\u971C\u528D\u7B26\u51CC\u7A7A\u6E05\u9CF4\uFF0C\u5D16\u58C1\u4E0A\u767E\u67C4\u6B98\u528D\u7ADF\u9F4A\u8072\u56DE\u61C9\uFF0C\u5316\u4F5C\u4E00\u9053\u6307\u5411\u9752\u5DDE\u7E3D\u58C7\u7684\u9748\u5149\u528D\u8B5C\uFF01",
          "zh-CN": "\u62B5\u8FD1\u4F20\u8BF4\u4E2D\u7684\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09\uFF0C\u9752\u971C\u5251\u7B26\u51CC\u7A7A\u6E05\u9E23\uFF0C\u5D16\u58C1\u4E0A\u767E\u67C4\u6B8B\u5251\u7ADF\u9F50\u58F0\u56DE\u5E94\uFF0C\u5316\u4F5C\u4E00\u9053\u6307\u5411\u9752\u5DDE\u603B\u575B\u7684\u7075\u5149\u5251\u8C31\uFF01",
          en: "Approaching Sword-Tide Isle (Osprey Islet), the talisman chimes in unison with a hundred cliffside blades, etching a luminous sword-chart."
        },
        objective: {
          "zh-TW": "\u822A\u62B5\u6771\u5357\u79D8\u5883\u3010\u528D\u6F6E\u5CF6\uFF08\u9D9A\u5DBC\uFF09\u3011\u6D77\u57DF\u611F\u61C9\u53E4\u528D\u5171\u9CF4",
          "zh-CN": "\u822A\u62B5\u4E1C\u5357\u79D8\u5883\u3010\u5251\u6F6E\u5C9B\uFF08\u9E57\u5C7F\uFF09\u3011\u6D77\u57DF\u611F\u5E94\u53E4\u5251\u5171\u9E23",
          en: "Sail into the waters of Sword-Tide Isle to attune the ancient blades"
        },
        targetPortId: "jianchao",
        rewardGold: 200,
        rewardRep: 12,
        rewardNotoriety: 15
      },
      {
        title: {
          "zh-TW": "\u7D42\u5377\uFF1A\u9752\u5DDE\u5448\u8B5C",
          "zh-CN": "\u7EC8\u5377\uFF1A\u9752\u5DDE\u5448\u8C31",
          en: "Chapter III: The Qingzhou Sword Ledger"
        },
        narrative: {
          "zh-TW": "\u4F60\u5C07\u528D\u6F6E\u53E4\u8B5C\u5448\u4EA4\u9752\u5DDE\u8700\u5C71\u528D\u5EEC\uFF0C\u638C\u9580\u8B9A\u4F60\u4FE0\u6C23\u8CAB\u6D77\uFF0C\u6555\u5C01\u4F60\u70BA\u9806\u5929\u5BA2\u537F\u528D\u5546\uFF0C\u4E26\u4EE5\u91CD\u91D1\u539A\u79AE\u76F8\u916C\u3002",
          "zh-CN": "\u4F60\u5C06\u5251\u6F6E\u53E4\u8C31\u5448\u4EA4\u9752\u5DDE\u8700\u5C71\u5251\u5E90\uFF0C\u638C\u95E8\u8D5E\u4F60\u4FA0\u6C14\u8D2F\u6D77\uFF0C\u6555\u5C01\u4F60\u4E3A\u987A\u5929\u5BA2\u537F\u5251\u5546\uFF0C\u5E76\u4EE5\u91CD\u91D1\u539A\u793C\u76F8\u916C\u3002",
          en: "Presenting the resonant sword-chart at Qingzhou\u2019s Shushan Sword Pavilion earns you the sect\u2019s formal patronage and a generous Shuntian stipend."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u3010\u9752\u5DDE\u57CE\u3011\u5411\u8700\u5C71\u528D\u5EEC\u5448\u4EA4\u528D\u6F6E\u53E4\u8B5C",
          "zh-CN": "\u6CCA\u9760\u3010\u9752\u5DDE\u57CE\u3011\u5411\u8700\u5C71\u5251\u5E90\u5448\u4EA4\u5251\u6F6E\u53E4\u8C31",
          en: "Dock at Qingzhou City to deliver the Sword-Tide ledger"
        },
        targetPortId: "qingzhou",
        rewardGold: 280,
        rewardRep: 18,
        rewardNotoriety: 20
      }
    ]
  },
  {
    id: "moonrise_truth",
    kingdom: "moonrise",
    title: {
      "zh-TW": "\u300A\u6708\u4E0B\u771F\u76F8\u30FB\u5F71\u6708\u5BC6\u5377\u300B",
      "zh-CN": "\u300A\u6708\u4E0B\u771F\u76F8\u30FB\u5F71\u6708\u5BC6\u5377\u300B",
      en: "Truth Beneath the Moon \u2014 Kagemoon Scroll"
    },
    subtitle: {
      "zh-TW": "\u53D7\u6708\u4EAC\u5F71\u6708\u6D3E\u6708\u59EC\u6697\u53EC\uFF0C\u9060\u8D74\u8FF7\u9727\u5F71\u9322\u5CF6\u8FFD\u67E5\u820A\u671D\u5BC6\u5370\uFF0C\u63ED\u958B\u897F\u6D77\u5F71\u885B\u7684\u5875\u5C01\u5F80\u4E8B\u3002",
      "zh-CN": "\u53D7\u6708\u4EAC\u5F71\u6708\u6D3E\u6708\u59EC\u6697\u53EC\uFF0C\u8FDC\u8D74\u8FF7\u96FE\u5F71\u94B1\u5C9B\u8FFD\u67E5\u65E7\u671D\u5BC6\u5370\uFF0C\u63ED\u5F00\u897F\u6D77\u5F71\u536B\u7684\u5C18\u5C01\u5F80\u4E8B\u3002",
      en: "Heed Lady Yueji of the Shadow-Moon School, recover a forgotten seal from Shadow-Coin Isle, and return to Tsukikyo."
    },
    chapters: [
      {
        title: {
          "zh-TW": "\u7B2C\u4E00\u5377\uFF1A\u6708\u59EC\u5BC6\u4EE4",
          "zh-CN": "\u7B2C\u4E00\u5377\uFF1A\u6708\u59EC\u5BC6\u4EE4",
          en: "Chapter I: Lady Yueji\u2019s Summons"
        },
        narrative: {
          "zh-TW": "\u6708\u4EAC\u516B\u91CD\u6AFB\u4E0B\uFF0C\u5F71\u6708\u6D3E\u6708\u59EC\u4EA4\u4ED8\u4E00\u76DE\u7384\u6708\u71C8\u7C60\uFF0C\u547D\u4F60\u8D81\u591C\u9727\u6F5B\u5F80\u50B3\u8AAA\u4E2D\u7684\u5F71\u9322\u5CF6\uFF0C\u5C0B\u56DE\u5931\u843D\u591A\u5E74\u7684\u5F71\u6708\u5BC6\u5377\u3002",
          "zh-CN": "\u6708\u4EAC\u516B\u91CD\u6A31\u4E0B\uFF0C\u5F71\u6708\u6D3E\u6708\u59EC\u4EA4\u4ED8\u4E00\u76CF\u7384\u6708\u706F\u7B3C\uFF0C\u547D\u4F60\u8D81\u591C\u96FE\u6F5C\u5F80\u4F20\u8BF4\u4E2D\u7684\u5F71\u94B1\u5C9B\uFF0C\u5BFB\u56DE\u5931\u843D\u591A\u5E74\u7684\u5F71\u6708\u5BC6\u5377\u3002",
          en: "Beneath Tsukikyo\u2019s double-petalled sakura, Lady Yueji hands you a shadow-moon lantern to pierce the mists guarding Shadow-Coin Isle."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u6708\u51FA\u5E1D\u570B\u3010\u6708\u4EAC\u3011\u63A5\u53D7\u5F71\u6708\u6D3E\u5BC6\u4EE4",
          "zh-CN": "\u6CCA\u9760\u6708\u51FA\u5E1D\u56FD\u3010\u6708\u4EAC\u3011\u63A5\u53D7\u5F71\u6708\u6D3E\u5BC6\u4EE4",
          en: "Dock at Tsukikyo to receive the Shadow-Moon commission"
        },
        targetPortId: "tsukikyo",
        rewardGold: 150,
        rewardRep: 10,
        rewardNotoriety: 10
      },
      {
        title: {
          "zh-TW": "\u7B2C\u4E8C\u5377\uFF1A\u5F71\u9322\u5C0B\u5370",
          "zh-CN": "\u7B2C\u4E8C\u5377\uFF1A\u5F71\u94B1\u5BFB\u5370",
          en: "Chapter II: Seal of Shadow-Coin Isle"
        },
        narrative: {
          "zh-TW": "\u7A7F\u904E\u5F71\u9322\u5CF6\u5916\u570D\u8FF7\u5D50\uFF0C\u7384\u6708\u71C8\u7C60\u7167\u51FA\u7901\u7A74\u6697\u5323\uFF0C\u88E1\u982D\u5C01\u5B58\u8457\u820A\u671D\u6D77\u8CBF\u8207\u5F71\u6708\u6D3E\u7DE0\u7D50\u7684\u9280\u5370\u5BC6\u7D04\uFF01",
          "zh-CN": "\u7A7F\u8FC7\u5F71\u94B1\u5C9B\u5916\u56F4\u8FF7\u5C9A\uFF0C\u7384\u6708\u706F\u7B3C\u7167\u51FA\u7901\u7A74\u6697\u5323\uFF0C\u91CC\u5934\u5C01\u5B58\u7740\u65E7\u671D\u6D77\u8D38\u4E0E\u5F71\u6708\u6D3E\u7F14\u7ED3\u7684\u94F6\u5370\u5BC6\u7EA6\uFF01",
          en: "Guiding your ship into Shadow-Coin Isle\u2019s sea-mist, the lantern reveals a hidden reef coffer holding the silver-sealed Kagemoon treaty."
        },
        objective: {
          "zh-TW": "\u822A\u62B5\u8FF7\u9727\u79D8\u5883\u3010\u5F71\u9322\u5CF6\u3011\u6D77\u57DF\u53D6\u56DE\u5F71\u6708\u5BC6\u5377",
          "zh-CN": "\u822A\u62B5\u8FF7\u96FE\u79D8\u5883\u3010\u5F71\u94B1\u5C9B\u3011\u6D77\u57DF\u53D6\u56DE\u5F71\u6708\u5BC6\u5377",
          en: "Sail to Shadow-Coin Isle to recover the Kagemoon scroll"
        },
        targetPortId: "yingqian",
        rewardGold: 220,
        rewardRep: 12,
        rewardNotoriety: 15
      },
      {
        title: {
          "zh-TW": "\u7D42\u5377\uFF1A\u6AFB\u4E0B\u8986\u547D",
          "zh-CN": "\u7EC8\u5377\uFF1A\u6A31\u4E0B\u8986\u547D",
          en: "Chapter III: Return Under Sakura"
        },
        narrative: {
          "zh-TW": "\u6708\u59EC\u6AA2\u8996\u9280\u5370\u5BC6\u5377\u5F8C\u5FAE\u5FAE\u9837\u9996\uFF1A\u300C\u897F\u6D77\u5F71\u885B\u6B20\u4F60\u4E00\u4EFD\u4EBA\u60C5\u3002\u300D\u6708\u4EAC\u7DAD\u65B0\u9662\u96A8\u5373\u8CDC\u4E88\u4F60\u5E1D\u570B\u901A\u5546\u79AE\u9047\u8207\u91CD\u8CDE\u3002",
          "zh-CN": "\u6708\u59EC\u68C0\u89C6\u94F6\u5370\u5BC6\u5377\u540E\u5FAE\u5FAE\u9894\u9996\uFF1A\u300C\u897F\u6D77\u5F71\u536B\u6B20\u4F60\u4E00\u4EFD\u4EBA\u60C5\u3002\u300D\u6708\u4EAC\u7EF4\u65B0\u9662\u968F\u5373\u8D50\u4E88\u4F60\u5E1D\u56FD\u901A\u5546\u793C\u9047\u4E0E\u91CD\u8D4F\u3002",
          en: 'Lady Yueji inspects the silver seal and bows: "The Shadow-Moon owes you a debt." Tsukikyo rewards you with imperial favor and bullion.'
        },
        objective: {
          "zh-TW": "\u91CD\u8FD4\u3010\u6708\u4EAC\u3011\u5C07\u5F71\u6708\u5BC6\u5377\u4EA4\u4E88\u6708\u59EC",
          "zh-CN": "\u91CD\u8FD4\u3010\u6708\u4EAC\u3011\u5C06\u5F71\u6708\u5BC6\u5377\u4EA4\u4E88\u6708\u59EC",
          en: "Return to Tsukikyo to deliver the Kagemoon scroll"
        },
        targetPortId: "tsukikyo",
        rewardGold: 300,
        rewardRep: 18,
        rewardNotoriety: 20
      }
    ]
  },
  {
    id: "blacktide_ledger",
    kingdom: "republic",
    title: {
      "zh-TW": "\u300A\u9ED1\u6F6E\u6697\u7D04\u30FB\u5343\u91D1\u5947\u8B00\u300B",
      "zh-CN": "\u300A\u9ED1\u6F6E\u6697\u7EA6\u30FB\u5343\u91D1\u5947\u8C0B\u300B",
      en: "The Blacktide Ledger \u2014 Sovereign Gambit"
    },
    subtitle: {
      "zh-TW": "\u8FFD\u67E5\u91D1\u9F0E\u901A\u795E\u5225\u5CF6\u5931\u7ACA\u7684\u79D8\u5E33\uFF0C\u7D93\u5CF0\u5317\u5E02\u6838\u5C0D\u7DDA\u7D22\uFF0C\u76F4\u62B5\u6625\u96E8\u57CE\u622A\u65B7\u9ED1\u6F6E\u8D70\u79C1\u7DB2\u3002",
      "zh-CN": "\u8FFD\u67E5\u91D1\u9F0E\u901A\u795E\u522B\u5C9B\u5931\u7A83\u7684\u79D8\u8D26\uFF0C\u7ECF\u5CF0\u5317\u5E02\u6838\u5BF9\u7EBF\u7D22\uFF0C\u76F4\u62B5\u6625\u96E8\u57CE\u622A\u65AD\u9ED1\u6F6E\u8D70\u79C1\u7F51\u3002",
      en: "Trace a stolen Jinding ledger through Fengbei City to Chunyu City and outwit Blacktide smugglers."
    },
    chapters: [
      {
        title: {
          "zh-TW": "\u7B2C\u4E00\u5377\uFF1A\u901A\u795E\u5931\u5E33",
          "zh-CN": "\u7B2C\u4E00\u5377\uFF1A\u901A\u795E\u5931\u8D26",
          en: "Chapter I: The Missing Ledger"
        },
        narrative: {
          "zh-TW": "\u91D1\u9F0E\u5CF6\u9322\u80FD\u901A\u795E\u6D3E\u7E3D\u68E7\u9A5A\u50B3\u79D8\u5E33\u5931\u7ACA\uFF0C\u64DA\u5831\u4E00\u6279\u84CB\u6709\u9ED1\u6F6E\u6697\u5370\u7684\u79C1\u904B\u8CA8\u55AE\u5DF2\u6D41\u5411\u897F\u5357\u9577\u5CF0\u5546\u6E2F\u5CF0\u5317\u5E02\u3002",
          "zh-CN": "\u91D1\u9F0E\u5C9B\u94B1\u80FD\u901A\u795E\u6D3E\u603B\u6808\u60CA\u4F20\u79D8\u8D26\u5931\u7A83\uFF0C\u636E\u62A5\u4E00\u6279\u76D6\u6709\u9ED1\u6F6E\u6697\u5370\u7684\u79C1\u8FD0\u8D27\u5355\u5DF2\u6D41\u5411\u897F\u5357\u957F\u5CF0\u5546\u6E2F\u5CF0\u5317\u5E02\u3002",
          en: "The Coin-Transcendent Counting House on Jinding reports a stolen master ledger\u2014its Blacktide-stamped manifests were last seen heading toward Fengbei City."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u5546\u696D\u5171\u548C\u3010\u91D1\u9F0E\u5CF6\u3011\u63A5\u4E0B\u79D8\u5E33\u8FFD\u67E5\u59D4\u8A17",
          "zh-CN": "\u6CCA\u9760\u5546\u4E1A\u5171\u548C\u3010\u91D1\u9F0E\u5C9B\u3011\u63A5\u4E0B\u79D8\u8D26\u8FFD\u67E5\u59D4\u6258",
          en: "Dock at Jinding Island to accept the ledger investigation"
        },
        targetPortId: "jinding",
        rewardGold: 160,
        rewardRep: 10,
        rewardNotoriety: 10
      },
      {
        title: {
          "zh-TW": "\u7B2C\u4E8C\u5377\uFF1A\u5CF0\u5317\u5C0D\u7C3F",
          "zh-CN": "\u7B2C\u4E8C\u5377\uFF1A\u5CF0\u5317\u5BF9\u7C3F",
          en: "Chapter II: Reckoning at Fengbei"
        },
        narrative: {
          "zh-TW": "\u5728\u5CF0\u5317\u5E02\u78BC\u982D\u8336\u68DA\u88E1\uFF0C\u4F60\u622A\u7372\u4E86\u534A\u518A\u6697\u5E33\uFF0C\u5E33\u9801\u76F4\u6307\u9577\u5CF0\u6C11\u570B\u6625\u96E8\u57CE\u7684\u4E00\u6279\u8ECD\u706B\u79C1\u8CA8\uFF01",
          "zh-CN": "\u5728\u5CF0\u5317\u5E02\u7801\u5934\u8336\u68DA\u91CC\uFF0C\u4F60\u622A\u83B7\u4E86\u534A\u518C\u6697\u8D26\uFF0C\u8D26\u9875\u76F4\u6307\u957F\u5CF0\u6C11\u56FD\u6625\u96E8\u57CE\u7684\u4E00\u6279\u519B\u706B\u79C1\u8D27\uFF01",
          en: "At Fengbei City\u2019s harbor teahouse, you intercept half the ciphered ledger pointing directly to a contraband shipment bound for Chunyu City."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u9577\u5CF0\u3010\u5CF0\u5317\u5E02\u3011\u67E5\u6838\u9ED1\u6F6E\u6697\u5E33\u7DDA\u7D22",
          "zh-CN": "\u6CCA\u9760\u957F\u5CF0\u3010\u5CF0\u5317\u5E02\u3011\u67E5\u6838\u9ED1\u6F6E\u6697\u8D26\u7EBF\u7D22",
          en: "Dock at Fengbei City to verify the Blacktide trail"
        },
        targetPortId: "fengbei",
        rewardGold: 230,
        rewardRep: 12,
        rewardNotoriety: 15
      },
      {
        title: {
          "zh-TW": "\u7D42\u5377\uFF1A\u6625\u96E8\u622A\u6F6E",
          "zh-CN": "\u7EC8\u5377\uFF1A\u6625\u96E8\u622A\u6F6E",
          en: "Chapter III: Gambit at Chunyu"
        },
        narrative: {
          "zh-TW": "\u4F60\u8D95\u5728\u9ED1\u6F6E\u8D70\u79C1\u5BA2\u63A5\u8CA8\u524D\u65BC\u6625\u96E8\u57CE\u5C07\u6697\u5E33\u5448\u4EA4\u6D0B\u884C\u8207\u9739\u9742\u5802\uFF0C\u6210\u529F\u7C89\u788E\u9ED1\u6F6E\u6697\u7D04\uFF0C\u8D0F\u5F97\u5546\u696D\u5171\u548C\u91CD\u91D1\u5609\u734E\uFF01",
          "zh-CN": "\u4F60\u8D76\u5728\u9ED1\u6F6E\u8D70\u79C1\u5BA2\u63A5\u8D27\u524D\u4E8E\u6625\u96E8\u57CE\u5C06\u6697\u8D26\u5448\u4EA4\u6D0B\u884C\u4E0E\u9739\u96F3\u5802\uFF0C\u6210\u529F\u7C89\u788E\u9ED1\u6F6E\u6697\u7EA6\uFF0C\u8D62\u5F97\u5546\u4E1A\u5171\u548C\u91CD\u91D1\u5609\u5956\uFF01",
          en: "Delivering the ciphered ledger in Chunyu City foils the Blacktide smuggling ring, earning lavish Republic gold and prestige."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u9577\u5CF0\u6C11\u570B\u3010\u6625\u96E8\u57CE\u3011\u622A\u65B7\u9ED1\u6F6E\u6697\u7D04",
          "zh-CN": "\u6CCA\u9760\u957F\u5CF0\u6C11\u56FD\u3010\u6625\u96E8\u57CE\u3011\u622A\u65AD\u9ED1\u6F6E\u6697\u7EA6",
          en: "Dock at Chunyu City to close the Blacktide ledger case"
        },
        targetPortId: "chunyu",
        rewardGold: 310,
        rewardRep: 18,
        rewardNotoriety: 20
      }
    ]
  },
  {
    id: "jingbei_oath",
    kingdom: "coalition",
    title: {
      "zh-TW": "\u300A\u9756\u5317\u76DF\u7D04\u30FB\u5BD2\u6E9F\u93AE\u5996\u8A18\u300B",
      "zh-CN": "\u300A\u9756\u5317\u76DF\u7EA6\u30FB\u5BD2\u6E9F\u9547\u5996\u8BB0\u300B",
      en: "The Jingbei Oath \u2014 Northern Demon Watch"
    },
    subtitle: {
      "zh-TW": "\u81EA\u9F8D\u5317\u6587\u8056\u66F8\u9662\u9818\u53D6\u56DB\u570B\u76DF\u66F8\uFF0C\u5317\u4E0A\u9756\u5317\u6E2F\u5713\u684C\u5BA3\u8A93\uFF0C\u5171\u6297\u5BD2\u6E9F\u5996\u6F6E\u3002",
      "zh-CN": "\u81EA\u9F99\u5317\u6587\u5723\u4E66\u9662\u9886\u53D6\u56DB\u56FD\u76DF\u4E66\uFF0C\u5317\u4E0A\u9756\u5317\u6E2F\u5706\u684C\u5BA3\u8A93\uFF0C\u5171\u6297\u5BD2\u6E9F\u5996\u6F6E\u3002",
      en: "Carry the Four-Kingdom accord from Longbei north to Jingbei Fortress and stand the watch against the Northern Abyss."
    },
    chapters: [
      {
        title: {
          "zh-TW": "\u7B2C\u4E00\u5377\uFF1A\u9F8D\u5317\u8ACB\u66F8",
          "zh-CN": "\u7B2C\u4E00\u5377\uFF1A\u9F99\u5317\u8BF7\u4E66",
          en: "Chapter I: The Longbei Dispatch"
        },
        narrative: {
          "zh-TW": "\u9F8D\u5317\u57CE\u6587\u8056\u66F8\u9662\u8207\u5929\u9053\u76DF\u7834\u5EDF\u7686\u50B3\u4F86\u6025\u5831\uFF1A\u5BD2\u5317\u4E03\u5C3E\u5996\u8266\u6D3B\u52D5\u65E5\u71BE\uFF0C\u6025\u9700\u5FE0\u52C7\u8239\u9577\u8B77\u9001\u56DB\u570B\u806F\u9632\u88DC\u7D66\u5BC6\u4EE4\u5317\u4E0A\u3002",
          "zh-CN": "\u9F99\u5317\u57CE\u6587\u5723\u4E66\u9662\u4E0E\u5929\u9053\u76DF\u7834\u5E99\u7686\u4F20\u6765\u6025\u62A5\uFF1A\u5BD2\u5317\u4E03\u5C3E\u5996\u8230\u6D3B\u52A8\u65E5\u70BD\uFF0C\u6025\u9700\u5FE0\u52C7\u8239\u957F\u62A4\u9001\u56DB\u56FD\u8054\u9632\u8865\u7ED9\u5BC6\u4EE4\u5317\u4E0A\u3002",
          en: "Urgent dispatches from Longbei warn of surging northern demon fleets; you take charge of the Coalition supply writ bound for Jingbei."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u3010\u9F8D\u5317\u57CE\u3011\u9818\u53D6\u56DB\u570B\u806F\u9632\u5BC6\u4EE4",
          "zh-CN": "\u6CCA\u9760\u3010\u9F99\u5317\u57CE\u3011\u9886\u53D6\u56DB\u56FD\u8054\u9632\u5BC6\u4EE4",
          en: "Dock at Longbei City to collect the Coalition dispatch"
        },
        targetPortId: "longbei",
        rewardGold: 180,
        rewardRep: 12,
        rewardNotoriety: 12
      },
      {
        title: {
          "zh-TW": "\u7B2C\u4E8C\u5377\uFF1A\u5BD2\u6E2F\u7ACB\u8A93",
          "zh-CN": "\u7B2C\u4E8C\u5377\uFF1A\u5BD2\u6E2F\u7ACB\u8A93",
          en: "Chapter II: Oath at the Round Table"
        },
        narrative: {
          "zh-TW": "\u4F60\u885D\u7834\u5BD2\u9727\u62B5\u9054\u9756\u5317\u6E2F\uFF0C\u65BC\u93AE\u5996\u53F8\u5713\u684C\u5448\u4EA4\u9F8D\u5317\u5BC6\u4EE4\u3002\u97D3\u5CB3\u5927\u90FD\u7763\u7576\u5834\u6AA2\u95B1\u9632\u52D9\uFF0C\u9080\u4F60\u5171\u540C\u5B88\u671B\u5317\u6E9F\u9632\u7DDA\u3002",
          "zh-CN": "\u4F60\u51B2\u7834\u5BD2\u96FE\u62B5\u8FBE\u9756\u5317\u6E2F\uFF0C\u4E8E\u9547\u5996\u53F8\u5706\u684C\u5448\u4EA4\u9F99\u5317\u5BC6\u4EE4\u3002\u97E9\u5CB3\u5927\u90FD\u7763\u5F53\u573A\u68C0\u9605\u9632\u52A1\uFF0C\u9080\u4F60\u5171\u540C\u5B88\u671B\u5317\u6E9F\u9632\u7EBF\u3002",
          en: "Breaking through the frost-mist into Jingbei Harbor, you present the writ at the Coalition Round Table before Marshal Han Yue."
        },
        objective: {
          "zh-TW": "\u6CCA\u9760\u3010\u9756\u5317\u6E2F\u3011\u5411\u93AE\u5996\u53F8\u5713\u684C\u905E\u4EA4\u806F\u9632\u5BC6\u4EE4",
          "zh-CN": "\u6CCA\u9760\u3010\u9756\u5317\u6E2F\u3011\u5411\u9547\u5996\u53F8\u5706\u684C\u9012\u4EA4\u8054\u9632\u5BC6\u4EE4",
          en: "Dock at Jingbei Fortress Port to deliver the Coalition writ"
        },
        targetPortId: "jingbei",
        rewardGold: 260,
        rewardRep: 15,
        rewardNotoriety: 18
      },
      {
        title: {
          "zh-TW": "\u7D42\u5377\uFF1A\u7384\u6838\u93AE\u6D77",
          "zh-CN": "\u7EC8\u5377\uFF1A\u7384\u6838\u9547\u6D77",
          en: "Chapter III: Cores of the Northern Watch"
        },
        narrative: {
          "zh-TW": "\u9756\u5317\u56DB\u570B\u806F\u9632\u6388\u4E88\u4F60\u300C\u93AE\u6D77\u5BA2\u537F\u300D\u5FBD\u8A18\uFF0C\u4E26\u81EA\u93AE\u5996\u5EAB\u4E2D\u64A5\u51FA\u5169\u679A\u7D14\u5316\u5BD2\u5317\u5996\u6838\u8207\u8C50\u539A\u8ECD\u9909\uFF0C\u5609\u52C9\u4F60\u885B\u8B77\u842C\u6D0B\u4E4B\u529F\uFF01",
          "zh-CN": "\u9756\u5317\u56DB\u56FD\u8054\u9632\u6388\u4E88\u4F60\u300C\u9547\u6D77\u5BA2\u537F\u300D\u5FBD\u8BB0\uFF0C\u5E76\u81EA\u9547\u5996\u5E93\u4E2D\u62E8\u51FA\u4E24\u679A\u7EAF\u5316\u5BD2\u5317\u5996\u6838\u4E0E\u4E30\u539A\u519B\u9977\uFF0C\u5609\u52C9\u4F60\u536B\u62A4\u4E07\u6D0B\u4E4B\u529F\uFF01",
          en: "The Jingbei Coalition names you Warden of the Northern Watch, awarding war silver and two purified Northern Demon Cores from the garrison vault!"
        },
        objective: {
          "zh-TW": "\u65BC\u3010\u9756\u5317\u6E2F\u3011\u9818\u53D6\u93AE\u5996\u53F8\u5609\u734E\u8207\u5BD2\u5317\u5996\u6838",
          "zh-CN": "\u4E8E\u3010\u9756\u5317\u6E2F\u3011\u9886\u53D6\u9547\u5996\u53F8\u5609\u5956\u4E0E\u5BD2\u5317\u5996\u6838",
          en: "Claim the Coalition commendation & Demon Cores at Jingbei Port"
        },
        targetPortId: "jingbei",
        rewardGold: 360,
        rewardRep: 20,
        rewardNotoriety: 25,
        rewardDemonCores: 2
      }
    ]
  }
];
var STORY_CHAIN_BY_ID = Object.fromEntries(
  STORY_CHAINS.map((chain) => [chain.id, chain])
);
var PORT_RUMORS = {
  jinding: [
    {
      "zh-TW": "\u9152\u9928\u8336\u5BA2\u4F4E\u8A9E\uFF1A\u300C\u9322\u80FD\u901A\u795E\u6D3E\u5728\u91D1\u9F0E\u5916\u7063\u53E6\u6709\u4E00\u5EA7\u300E\u901A\u795E\u5225\u5CF6\u300F\uFF0C\u5C08\u6536\u56DB\u570B\u73CD\u5947\u8207\u5996\u6838\uFF0C\u9023\u5546\u6703\u9577\u8001\u90FD\u4E0D\u8F15\u6613\u5916\u50B3\uFF01\u300D",
      "zh-CN": "\u9152\u9986\u8336\u5BA2\u4F4E\u8BED\uFF1A\u300C\u94B1\u80FD\u901A\u795E\u6D3E\u5728\u91D1\u9F0E\u5916\u6E7E\u53E6\u6709\u4E00\u5EA7\u300E\u901A\u795E\u522B\u5C9B\u300F\uFF0C\u4E13\u6536\u56DB\u56FD\u73CD\u5947\u4E0E\u5996\u6838\uFF0C\u8FDE\u5546\u4F1A\u957F\u8001\u90FD\u4E0D\u8F7B\u6613\u5916\u4F20\uFF01\u300D",
      en: 'Tavern whisper: "The Coin-Transcendent Sect keeps a private annex isle off Jinding where rare curios and demon cores change hands behind closed doors."'
    },
    {
      "zh-TW": "\u8001\u8239\u9577\u62CD\u684C\u9053\uFF1A\u300C\u6628\u591C\u6D77\u904B\u5BA2\u8239\u300E\u5E73\u6D77\u865F\u300F\u9032\u6E2F\u6642\uFF0C\u8235\u624B\u767C\u8A93\u5728\u897F\u5357\u6DF1\u6D77\u671B\u898B\u4E00\u689D\u7FE1\u7FE0\u9C57\u5149\u7684\u300E\u6EC4\u6D77\u7384\u86DF\u300F\u7FFB\u6D6A\u800C\u904E\uFF01\u300D",
      "zh-CN": "\u8001\u8239\u957F\u62CD\u684C\u9053\uFF1A\u300C\u6628\u591C\u6D77\u8FD0\u5BA2\u8239\u300E\u5E73\u6D77\u53F7\u300F\u8FDB\u6E2F\u65F6\uFF0C\u8235\u624B\u53D1\u8A93\u5728\u897F\u5357\u6DF1\u6D77\u671B\u89C1\u4E00\u6761\u7FE1\u7FE0\u9CDE\u5149\u7684\u300E\u6CA7\u6D77\u7384\u86DF\u300F\u7FFB\u6D6A\u800C\u8FC7\uFF01\u300D",
      en: 'An old captain slams his cup: "The packet liner Pinghai docked last night\u2014her helmsman swears an emerald-scaled Sea Serpent breached in the southwest deep!"'
    }
  ],
  qingzhou: [
    {
      "zh-TW": "\u78BC\u982D\u8AAA\u66F8\u4EBA\u64AB\u5C3A\u9053\uFF1A\u300C\u6BCF\u9022\u6708\u5713\u5927\u6F6E\uFF0C\u6771\u5357\u528D\u6F6E\u5CF6\u4E0A\u7684\u767E\u67C4\u53E4\u528D\u4FBF\u6703\u9F4A\u9CF4\uFF0C\u8700\u5C71\u5F1F\u5B50\u7E3D\u5728\u9752\u5DDE\u6311\u9078\u4EBA\u624B\u524D\u53BB\u807D\u6F6E\u554F\u528D\u3002\u300D",
      "zh-CN": "\u7801\u5934\u8BF4\u4E66\u4EBA\u629A\u5C3A\u9053\uFF1A\u300C\u6BCF\u9022\u6708\u5706\u5927\u6F6E\uFF0C\u4E1C\u5357\u5251\u6F6E\u5C9B\u4E0A\u7684\u767E\u67C4\u53E4\u5251\u4FBF\u4F1A\u9F50\u9E23\uFF0C\u8700\u5C71\u5F1F\u5B50\u603B\u5728\u9752\u5DDE\u6311\u9009\u4EBA\u624B\u524D\u53BB\u542C\u6F6E\u95EE\u5251\u3002\u300D",
      en: 'Harbor storyteller: "At spring tide, a hundred ancient blades sing on Sword-Tide Isle\u2014Shushan elders in Qingzhou always seek bold captains to chart it."'
    },
    {
      "zh-TW": "\u6F15\u904B\u638C\u6AC3\u7B11\u8AC7\uFF1A\u300C\u628A\u91D1\u9F0E\u6D77\u9E7D\u904B\u4F86\u9752\u5DDE\uFF0C\u518D\u8F09\u4E00\u8239\u9806\u5929\u9326\u7DDE\u8207\u53E4\u7AAF\u74F7\u56DE\u91D1\u9F0E\u6216\u6708\u4EAC\uFF0C\u9019\u689D\u822A\u7DDA\u7A69\u8CFA\u4E0D\u8CE0\uFF01\u300D",
      "zh-CN": "\u6F15\u8FD0\u638C\u67DC\u7B11\u8C08\uFF1A\u300C\u628A\u91D1\u9F0E\u6D77\u76D0\u8FD0\u6765\u9752\u5DDE\uFF0C\u518D\u8F7D\u4E00\u8239\u987A\u5929\u9526\u7F0E\u4E0E\u53E4\u7A91\u74F7\u56DE\u91D1\u9F0E\u6216\u6708\u4EAC\uFF0C\u8FD9\u6761\u822A\u7EBF\u7A33\u8D5A\u4E0D\u8D54\uFF01\u300D",
      en: 'Canal factor\u2019s tip: "Bring Jinding sea salt east to Qingzhou, then haul Shuntian silk and royal porcelain back west\u2014pure profit every voyage!"'
    }
  ],
  longbei: [
    {
      "zh-TW": "\u8336\u5BEE\u8001\u5352\u58D3\u4F4E\u8072\u97F3\uFF1A\u300C\u9F8D\u5317\u57CE\u5916\u7834\u5EDF\u4E43\u662F\u5929\u9053\u76DF\u7E3D\u8235\uFF0C\u770B\u9580\u7684\u807E\u5A46\u5A46\u8033\u6735\u96D6\u80CC\uFF0C\u5929\u4E0B\u56DB\u6D77\u7684\u6697\u6A01\u6D88\u606F\u537B\u9003\u4E0D\u904E\u5979\u7684\u773C\u775B\u3002\u300D",
      "zh-CN": "\u8336\u5BEE\u8001\u5352\u538B\u4F4E\u58F0\u97F3\uFF1A\u300C\u9F99\u5317\u57CE\u5916\u7834\u5E99\u4E43\u662F\u5929\u9053\u76DF\u603B\u8235\uFF0C\u770B\u95E8\u7684\u804B\u5A46\u5A46\u8033\u6735\u867D\u80CC\uFF0C\u5929\u4E0B\u56DB\u6D77\u7684\u6697\u6869\u6D88\u606F\u5374\u9003\u4E0D\u8FC7\u5979\u7684\u773C\u775B\u3002\u300D",
      en: 'Veteran in the teahouse: "That ruined temple outside Longbei is Tiandao League\u2019s true hall\u2014Granny Deaf at the gate may not hear thunder, yet she misses no secret at sea."'
    },
    {
      "zh-TW": "\u7926\u5546\u559D\u4E86\u4E00\u53E3\u70C8\u9152\uFF1A\u300C\u91DC\u5C71\u7384\u9435\u904B\u53BB\u9756\u5317\u6E2F\u6700\u6436\u624B\uFF0C\u93AE\u5996\u53F8\u62FF\u5B83\u4FEE\u88DC\u9435\u6BBC\u8239\uFF0C\u51FA\u624B\u5411\u4F86\u95CA\u7DBD\uFF01\u300D",
      "zh-CN": "\u77FF\u5546\u559D\u4E86\u4E00\u53E3\u70C8\u9152\uFF1A\u300C\u91DC\u5C71\u7384\u94C1\u8FD0\u53BB\u9756\u5317\u6E2F\u6700\u62A2\u624B\uFF0C\u9547\u5996\u53F8\u62FF\u5B83\u4FEE\u8865\u94C1\u58F3\u8239\uFF0C\u51FA\u624B\u5411\u6765\u9614\u7EF0\uFF01\u300D",
      en: 'Ore broker\u2019s tip: "Fushan black iron fetches top silver up at Jingbei Fortress\u2014the Demon-Quelling Bureau buys every ingot for their ironclads."'
    }
  ],
  tsukikyo: [
    {
      "zh-TW": "\u6AFB\u82B1\u9152\u8086\u7684\u6D6A\u4EBA\u4F4E\u8072\u9053\uFF1A\u300C\u5F71\u6708\u6D3E\u6708\u59EC\u8FD1\u65E5\u983B\u983B\u6D3E\u5FEB\u8239\u897F\u51FA\uFF0C\u807D\u8AAA\u8207\u8FF7\u9727\u4E2D\u7684\u5F71\u9322\u5CF6\u53E4\u5370\u6709\u95DC\uFF0C\u5C0B\u5E38\u8239\u96BB\u9760\u8FD1\u4FBF\u6703\u8FF7\u822A\u3002\u300D",
      "zh-CN": "\u6A31\u82B1\u9152\u8086\u7684\u6D6A\u4EBA\u4F4E\u58F0\u9053\uFF1A\u300C\u5F71\u6708\u6D3E\u6708\u59EC\u8FD1\u65E5\u9891\u9891\u6D3E\u5FEB\u8239\u897F\u51FA\uFF0C\u542C\u8BF4\u4E0E\u8FF7\u96FE\u4E2D\u7684\u5F71\u94B1\u5C9B\u53E4\u5370\u6709\u5173\uFF0C\u5BFB\u5E38\u8239\u53EA\u9760\u8FD1\u4FBF\u4F1A\u8FF7\u822A\u3002\u300D",
      en: 'Ronin at the sakura inn: "Lady Yueji of the Shadow-Moon has sent swift sloops toward Shadow-Coin Isle\u2014ordinary ships lose their bearings in its mist."'
    },
    {
      "zh-TW": "\u8FF4\u8239\u8239\u982D\u7B11\u9053\uFF1A\u300C\u6708\u4EAC\u7684\u82B1\u971E\u79D8\u91C0\u8207\u9280\u898B\u5C71\u9280\u9320\u904B\u5F80\u5357\u65B9\u7684\u6625\u96E8\u57CE\u8207\u91D1\u9F0E\u5CF6\uFF0C\u7E3D\u80FD\u8CE3\u51FA\u8B93\u4EBA\u7B11\u958B\u61F7\u7684\u597D\u50F9\u9322\uFF01\u300D",
      "zh-CN": "\u56DE\u8239\u8239\u5934\u7B11\u9053\uFF1A\u300C\u6708\u4EAC\u7684\u82B1\u971E\u79D8\u917F\u4E0E\u94F6\u89C1\u5C71\u94F6\u952D\u8FD0\u5F80\u5357\u65B9\u7684\u6625\u96E8\u57CE\u4E0E\u91D1\u9F0E\u5C9B\uFF0C\u603B\u80FD\u5356\u51FA\u8BA9\u4EBA\u7B11\u5F00\u6000\u7684\u597D\u4EF7\u94B1\uFF01\u300D",
      en: 'Kaisen skipper grins: "Hanakasumi sake and Mount Ginmi silver ingots from Tsukikyo command princely margins down in Chunyu and Jinding!"'
    }
  ],
  chunyu: [
    {
      "zh-TW": "\u9577\u5CF0\u9738\u62F3\u6A13\u5916\u7684\u6B66\u751F\u62B1\u62F3\u7B11\u9053\uFF1A\u300C\u54B1\u9738\u62F3\u6A13\u8207\u9739\u9742\u5802\u5411\u4F86\u4E0D\u6035\u9ED1\u6F6E\u6D77\u76DC\uFF0C\u53EA\u662F\u897F\u5357\u5916\u6D77\u8FD1\u4F86\u6709\u6EC4\u6D77\u7384\u86DF\u8208\u98A8\u4F5C\u6D6A\uFF0C\u51FA\u6D77\u5F97\u591A\u5099\u706B\u7832\uFF01\u300D",
      "zh-CN": "\u957F\u5CF0\u9738\u62F3\u697C\u5916\u7684\u6B66\u751F\u62B1\u62F3\u7B11\u9053\uFF1A\u300C\u54B1\u9738\u62F3\u697C\u4E0E\u9739\u96F3\u5802\u5411\u6765\u4E0D\u6035\u9ED1\u6F6E\u6D77\u76D7\uFF0C\u53EA\u662F\u897F\u5357\u5916\u6D77\u8FD1\u6765\u6709\u6CA7\u6D77\u7384\u86DF\u5174\u98CE\u4F5C\u6D6A\uFF0C\u51FA\u6D77\u5F97\u591A\u5907\u706B\u70AE\uFF01\u300D",
      en: 'Disciple outside Changfeng Hegemon-Fist Hall: "We fear no Blacktide corsair, yet the Abyssal Sea Serpent stirring the southwest deep demands heavy broadsides!"'
    },
    {
      "zh-TW": "\u6D0B\u884C\u8CB7\u8FA6\u4F4E\u8072\u900F\u98A8\uFF1A\u300C\u807D\u8AAA\u9577\u5CF0\u6771\u5CB8\u85CF\u8457\u4E00\u8655\u7121\u8239\u5862\u7684\u79D8\u5BC6\u6F01\u6E21\u300E\u86C7\u86BA\u6E21\u300F\uFF0C\u53EA\u6709\u81EA\u99D5\u5FEB\u8239\u7684\u8001\u6D77\u5BA2\u6478\u5F97\u9032\u53BB\u3002\u300D",
      "zh-CN": "\u6D0B\u884C\u4E70\u529E\u4F4E\u58F0\u900F\u98CE\uFF1A\u300C\u542C\u8BF4\u957F\u5CF0\u4E1C\u5CB8\u85CF\u7740\u4E00\u5904\u65E0\u8239\u575E\u7684\u79D8\u5BC6\u6E14\u6E21\u300E\u86C7\u86BA\u6E21\u300F\uFF0C\u53EA\u6709\u81EA\u9A7E\u5FEB\u8239\u7684\u8001\u6D77\u5BA2\u6478\u5F97\u8FDB\u53BB\u3002\u300D",
      en: 'Guild comprador whispers: "A hidden fishing landing called Sheran Cove lies along Changfeng\u2019s eastern shore\u2014no ferries run there, only lone captains find it."'
    }
  ],
  jingbei: [
    {
      "zh-TW": "\u93AE\u5996\u53F8\u6821\u5C09\u64E6\u62ED\u9577\u5200\u9053\uFF1A\u300C\u56DB\u570B\u4F7F\u7BC0\u6BCF\u5B63\u7686\u805A\u65BC\u9756\u5317\u76DF\u7D04\u5713\u684C\uFF0C\u51E1\u80FD\u64CA\u9000\u5317\u6E9F\u5996\u6BCD\u8266\u6216\u737B\u4E0A\u5BD2\u5317\u5996\u6838\u7684\u8239\u9577\uFF0C\u56DB\u570B\u7686\u6703\u539A\u52A0\u8912\u734E\uFF01\u300D",
      "zh-CN": "\u9547\u5996\u53F8\u6821\u5C09\u64E6\u62ED\u957F\u5200\u9053\uFF1A\u300C\u56DB\u56FD\u4F7F\u8282\u6BCF\u5B63\u7686\u805A\u4E8E\u9756\u5317\u76DF\u7EA6\u5706\u684C\uFF0C\u51E1\u80FD\u51FB\u9000\u5317\u6E9F\u5996\u6BCD\u8230\u6216\u732E\u4E0A\u5BD2\u5317\u5996\u6838\u7684\u8239\u957F\uFF0C\u56DB\u56FD\u7686\u4F1A\u539A\u52A0\u8912\u5956\uFF01\u300D",
      en: 'Garrison officer whets his blade: "Envoys of all Four Kingdoms meet at the Jingbei Round Table\u2014captains who slay the Dreadnought or deliver Demon Cores earn universal acclaim."'
    },
    {
      "zh-TW": "\u5BD2\u6D77\u77AD\u671B\u624B\u54C8\u6C23\u9053\uFF1A\u300C\u5317\u65B9\u5BD2\u9727\u4E00\u964D\uFF0C\u8239\u901F\u4FBF\u6703\u9072\u6EEF\uFF0C\u552F\u6709\u9806\u98A8\u6EFF\u5E06\u6216\u501F\u6587\u8056\u66F8\u9662\u7684\u5947\u9580\u501F\u98A8\u9663\u65B9\u80FD\u7834\u9727\u800C\u884C\u3002\u300D",
      "zh-CN": "\u5BD2\u6D77\u77AD\u671B\u624B\u54C8\u6C14\u9053\uFF1A\u300C\u5317\u65B9\u5BD2\u96FE\u4E00\u964D\uFF0C\u8239\u901F\u4FBF\u4F1A\u8FDF\u6EDE\uFF0C\u552F\u6709\u987A\u98CE\u6EE1\u5E06\u6216\u501F\u6587\u5723\u4E66\u9662\u7684\u5947\u95E8\u501F\u98CE\u9635\u65B9\u80FD\u7834\u96FE\u800C\u884C\u3002\u300D",
      en: 'Northern lookout shivers: "When Frost Mist settles over the strait, only a broad reach\u2014or the Academy\u2019s Qimen Borrowed-Gale\u2014keeps a hull flying."'
    }
  ],
  blacktide: [
    {
      "zh-TW": "\u9ED1\u6F6E\u9152\u9928\u88E1\u7368\u773C\u6C34\u624B\u7370\u7B11\uFF1A\u300C\u6D77\u76DC\u738B\u76DF\u7684\u898F\u77E9\u5F88\u7C21\u55AE\u2014\u2014\u60F3\u96C7\u6700\u6703\u64AC\u6C89\u8239\u6697\u683C\u7684\u9ED1\u6F6E\u6D77\u76DC\u773E\uFF0C\u5168\u842C\u6D0B\u5C31\u53EA\u6709\u9ED1\u6F6E\u4E4B\u6E2F\u627E\u5F97\u5230\uFF01\u300D",
      "zh-CN": "\u9ED1\u6F6E\u9152\u9986\u91CC\u72EC\u773C\u6C34\u624B\u72DE\u7B11\uFF1A\u300C\u6D77\u76D7\u738B\u76DF\u7684\u89C4\u77E9\u5F88\u7B80\u5355\u2014\u2014\u60F3\u96C7\u6700\u4F1A\u64AC\u6C89\u8239\u6697\u683C\u7684\u9ED1\u6F6E\u6D77\u76D7\u4F17\uFF0C\u5168\u4E07\u6D0B\u5C31\u53EA\u6709\u9ED1\u6F6E\u4E4B\u6E2F\u627E\u5F97\u5230\uFF01\u300D",
      en: 'One-eyed corsair cackles: "Want Blacktide raiders who know every hidden bullion locker on a sinking hull? You\u2019ll only hire \u2019em right here in Blacktide Haven!"'
    },
    {
      "zh-TW": "\u8D70\u79C1\u8235\u624B\u58D3\u4F4E\u5E3D\u6CBF\uFF1A\u300C\u65B7\u9B42\u6C34\u9053\u5357\u5317\u5169\u6F29\u541E\u904E\u4E0D\u5C11\u8CAA\u5FC3\u5546\u8239\uFF0C\u4F46\u807D\u8AAA\u6EC4\u6D77\u7384\u86DF\u5B88\u8457\u7684\u897F\u5357\u6DF1\u6D77\u88E1\uFF0C\u6F02\u8457\u9023\u6D77\u76DC\u738B\u90FD\u773C\u7D05\u7684\u79D8\u5BF6\uFF01\u300D",
      "zh-CN": "\u8D70\u79C1\u8235\u624B\u538B\u4F4E\u5E3D\u6CBF\uFF1A\u300C\u65AD\u9B42\u6C34\u9053\u5357\u5317\u4E24\u6F29\u541E\u8FC7\u4E0D\u5C11\u8D2A\u5FC3\u5546\u8239\uFF0C\u4F46\u542C\u8BF4\u6CA7\u6D77\u7384\u86DF\u5B88\u7740\u7684\u897F\u5357\u6DF1\u6D77\u91CC\uFF0C\u6F02\u7740\u8FDE\u6D77\u76D7\u738B\u90FD\u773C\u7EA2\u7684\u79D8\u5B9D\uFF01\u300D",
      en: 'Smuggler tilts his hat: "Soul-Severing Strait\u2019s whirlpools swallow greedy hulls, yet the southwest deep haunted by the Sea Serpent holds relics even Pirate Kings covet."'
    }
  ],
  jianchao: [
    {
      "zh-TW": "\u6D77\u98A8\u63A0\u904E\u9D9A\u5DBC\u5CED\u58C1\uFF0C\u6B98\u528D\u8F15\u9CF4\u5F77\u5F7F\u5728\u8A34\u8AAA\u767E\u5E74\u524D\u8700\u5C71\u5148\u8CE2\u65BC\u6B64\u65AC\u86DF\u93AE\u6D77\u7684\u820A\u4E8B\u3002",
      "zh-CN": "\u6D77\u98CE\u63A0\u8FC7\u9E57\u5C7F\u5CED\u58C1\uFF0C\u6B8B\u5251\u8F7B\u9E23\u4EFF\u4F5B\u5728\u8BC9\u8BF4\u767E\u5E74\u524D\u8700\u5C71\u5148\u8D24\u4E8E\u6B64\u65A9\u86DF\u9547\u6D77\u7684\u65E7\u4E8B\u3002",
      en: "Sea winds sweep across Osprey Islet\u2019s cliffs, humming through ancient blades that once stood watch over the eastern sea."
    },
    {
      "zh-TW": "\u7901\u77F3\u9593\u523B\u8457\u4E00\u884C\u528D\u75D5\uFF1A\u300C\u528D\u9CF4\u6771\u5357\uFF0C\u8B5C\u6B78\u9752\u5DDE\u2014\u2014\u6709\u7DE3\u5BA2\u537F\u53EF\u6191\u6B64\u5370\u8D74\u9752\u5DDE\u528D\u5EEC\u8986\u547D\u3002\u300D",
      "zh-CN": "\u7901\u77F3\u95F4\u523B\u7740\u4E00\u884C\u5251\u75D5\uFF1A\u300C\u5251\u9E23\u4E1C\u5357\uFF0C\u8C31\u5F52\u9752\u5DDE\u2014\u2014\u6709\u7F18\u5BA2\u537F\u53EF\u51ED\u6B64\u5370\u8D74\u9752\u5DDE\u5251\u5E90\u8986\u547D\u3002\u300D",
      en: 'Sword-carved inscription on the cliff: "When blades sing in the southeast, bear the ledger back to Qingzhou\u2019s Sword Pavilion."'
    }
  ],
  yingqian: [
    {
      "zh-TW": "\u6F6E\u9000\u6642\u9732\u51FA\u534A\u622A\u820A\u671D\u9285\u9322\u7891\uFF0C\u7891\u9670\u6697\u523B\u5F71\u6708\u7D0B\uFF0C\u4F3C\u8207\u6708\u4EAC\u5F71\u6708\u6D3E\u7684\u79D8\u53F2\u76F8\u9023\u3002",
      "zh-CN": "\u6F6E\u9000\u65F6\u9732\u51FA\u534A\u622A\u65E7\u671D\u94DC\u94B1\u7891\uFF0C\u7891\u9634\u6697\u523B\u5F71\u6708\u7EB9\uFF0C\u4F3C\u4E0E\u6708\u4EAC\u5F71\u6708\u6D3E\u7684\u79D8\u53F2\u76F8\u8FDE\u3002",
      en: "Low tide exposes a half-submerged coin stele bearing a Shadow-Moon crest linked to Tsukikyo\u2019s hidden chronicles."
    },
    {
      "zh-TW": "\u6D77\u9727\u88E1\u96B1\u7D04\u50B3\u4F86\u53E4\u8001\u7B97\u76E4\u8072\uFF0C\u8001\u6C34\u624B\u7686\u8A00\u5F71\u9322\u5CF6\u66FE\u662F\u9322\u80FD\u901A\u795E\u6D3E\u8207\u6708\u51FA\u6697\u4F7F\u4EA4\u5272\u9280\u9320\u7684\u79D8\u6E2F\u3002",
      "zh-CN": "\u6D77\u96FE\u91CC\u9690\u7EA6\u4F20\u6765\u53E4\u8001\u7B97\u76D8\u58F0\uFF0C\u8001\u6C34\u624B\u7686\u8A00\u5F71\u94B1\u5C9B\u66FE\u662F\u94B1\u80FD\u901A\u795E\u6D3E\u4E0E\u6708\u51FA\u6697\u4F7F\u4EA4\u5272\u94F6\u952D\u7684\u79D8\u6E2F\u3002",
      en: "Phantom abacus clicks drift through the mist\u2014old salts say Shadow-Coin Isle was once a clandestine clearinghouse between Jinding and Moonrise."
    }
  ],
  fengbei: [
    {
      "zh-TW": "\u5CF0\u5317\u5E02\u78BC\u982D\u7684\u8AAA\u66F8\u7FC1\u9053\uFF1A\u300C\u54B1\u9577\u5CF0\u5317\u6E2F\u5411\u4F86\u5546\u8CC8\u96F2\u96C6\uFF0C\u8FD1\u4F86\u537B\u5E38\u6709\u9ED1\u6F6E\u8D70\u79C1\u5BA2\u5728\u68E7\u623F\u6697\u6E21\u8CA8\u55AE\u3002\u300D",
      "zh-CN": "\u5CF0\u5317\u5E02\u7801\u5934\u7684\u8BF4\u4E66\u7FC1\u9053\uFF1A\u300C\u54B1\u957F\u5CF0\u5317\u6E2F\u5411\u6765\u5546\u8D3E\u4E91\u96C6\uFF0C\u8FD1\u6765\u5374\u5E38\u6709\u9ED1\u6F6E\u8D70\u79C1\u5BA2\u5728\u6808\u623F\u6697\u6E21\u8D27\u5355\u3002\u300D",
      en: 'Harbor chronicler at Fengbei City: "Changfeng\u2019s northern port bustles with trade\u2014yet Blacktide smugglers now swap ciphered manifests in the warehouses."'
    },
    {
      "zh-TW": "\u904E\u8DEF\u5BA2\u8239\u300E\u5E73\u6D77\u865F\u300F\u7684\u6C34\u624B\u559D\u8457\u8336\u8AAA\uFF1A\u300C\u5F9E\u5CF0\u5317\u5E02\u51FA\u6E2F\u4E0D\u4E45\u4FBF\u903C\u8FD1\u6EC4\u6D77\u7384\u86DF\u51FA\u6C92\u7684\u897F\u5357\u6DF1\u6D77\uFF0C\u6700\u597D\u7D50\u4F34\u8B77\u822A\u518D\u95D6\uFF01\u300D",
      "zh-CN": "\u8FC7\u8DEF\u5BA2\u8239\u300E\u5E73\u6D77\u53F7\u300F\u7684\u6C34\u624B\u559D\u7740\u8336\u8BF4\uFF1A\u300C\u4ECE\u5CF0\u5317\u5E02\u51FA\u6E2F\u4E0D\u4E45\u4FBF\u903C\u8FD1\u6CA7\u6D77\u7384\u86DF\u51FA\u6CA1\u7684\u897F\u5357\u6DF1\u6D77\uFF0C\u6700\u597D\u7ED3\u4F34\u62A4\u822A\u518D\u95EF\uFF01\u300D",
      en: 'Sailor off the packet Pinghai warns: "Sailing out from Fengbei City puts you near the Abyssal Sea Serpent\u2019s hunting grounds\u2014bring escort frigates!"'
    }
  ],
  silvercross: [
    {
      "zh-TW": "\u9280\u6E21\u6E21\u53E3\u7684\u8001\u6F01\u7FC1\u6307\u8457\u5317\u9762\u8AAA\uFF1A\u300C\u5929\u6C23\u6674\u6717\u6642\uFF0C\u5F9E\u9280\u6E21\u5317\u5D16\u80FD\u671B\u898B\u9756\u5317\u6E2F\u7684\u70FD\u706B\uFF0C\u4E5F\u80FD\u807D\u898B\u8700\u5C71\u5206\u58C7\u528D\u4FEE\u6668\u7DF4\u7684\u96F7\u9CF4\u3002\u300D",
      "zh-CN": "\u94F6\u6E21\u6E21\u53E3\u7684\u8001\u6E14\u7FC1\u6307\u7740\u5317\u9762\u8BF4\uFF1A\u300C\u5929\u6C14\u6674\u6717\u65F6\uFF0C\u4ECE\u94F6\u6E21\u5317\u5D16\u80FD\u671B\u89C1\u9756\u5317\u6E2F\u7684\u70FD\u706B\uFF0C\u4E5F\u80FD\u542C\u89C1\u8700\u5C71\u5206\u575B\u5251\u4FEE\u6668\u7EC3\u7684\u96F7\u9E23\u3002\u300D",
      en: 'Silvercross ferryman points north: "On clear mornings you can spot Jingbei\u2019s watch-beacons from our cliffs and hear Shushan adepts calling thunder."'
    },
    {
      "zh-TW": "\u5546\u65C5\u8336\u8086\u6D41\u50B3\uFF1A\u300C\u51E1\u662F\u525B\u5F9E\u9280\u6E21\u93AE\u51FA\u767C\u7684\u8239\u9577\uFF0C\u82E5\u5148\u62DC\u8A2A\u8700\u5C71\u5206\u58C7\u9818\u4E0B\u554F\u528D\u4E4B\u8A17\uFF0C\u4FBF\u80FD\u4E00\u8DEF\u5F9E\u528D\u6F6E\u5CF6\u63DA\u540D\u81F3\u9752\u5DDE\uFF01\u300D",
      "zh-CN": "\u5546\u65C5\u8336\u8086\u6D41\u4F20\uFF1A\u300C\u51E1\u662F\u521A\u4ECE\u94F6\u6E21\u9547\u51FA\u53D1\u7684\u8239\u957F\uFF0C\u82E5\u5148\u62DC\u8BBF\u8700\u5C71\u5206\u575B\u9886\u4E0B\u95EE\u5251\u4E4B\u6258\uFF0C\u4FBF\u80FD\u4E00\u8DEF\u4ECE\u5251\u6F6E\u5C9B\u626C\u540D\u81F3\u9752\u5DDE\uFF01\u300D",
      en: 'Teahouse rumor: "Captains who accept the Silvercross Sanctuary\u2019s Sword-Tide quest earn renown all the way to Qingzhou City."'
    }
  ],
  sheran: [
    {
      "zh-TW": "\u86C7\u86BA\u6E21\u7684\u96B1\u4E16\u6F01\u7236\u64FA\u624B\u9053\uFF1A\u300C\u6B64\u5730\u7121\u5B98\u7A05\u3001\u7121\u8239\u5862\uFF0C\u552F\u7368\u5076\u723E\u6F02\u4F86\u897F\u5357\u6DF1\u6D77\u7384\u86DF\u892A\u4E0B\u7684\u9748\u9C57\u8207\u53E4\u8239\u6B98\u5BF6\u3002\u300D",
      "zh-CN": "\u86C7\u86BA\u6E21\u7684\u9690\u4E16\u6E14\u7236\u6446\u624B\u9053\uFF1A\u300C\u6B64\u5730\u65E0\u5B98\u7A0E\u3001\u65E0\u8239\u575E\uFF0C\u552F\u72EC\u5076\u5C14\u6F02\u6765\u897F\u5357\u6DF1\u6D77\u7384\u86DF\u892A\u4E0B\u7684\u7075\u9CDE\u4E0E\u53E4\u8239\u6B8B\u5B9D\u3002\u300D",
      en: 'Reclusive fisherman at Sheran Cove: "No harbor taxes or shipyards here\u2014just quiet shelter and the occasional relic washed in from the Sea Serpent\u2019s trench."'
    },
    {
      "zh-TW": "\u6E21\u53E3\u77F3\u5C4B\u7559\u8457\u6C5F\u6E56\u524D\u8F29\u7684\u58A8\u8DE1\uFF1A\u300C\u5317\u671B\u6625\u96E8\u9738\u62F3\u6A13\uFF0C\u6771\u907F\u9ED1\u6F6E\u65B7\u9B42\u6F29\uFF0C\u81EA\u99D5\u5B64\u821F\u8005\u53EF\u5728\u6B64\u907F\u98A8\u6574\u5E06\u3002\u300D",
      "zh-CN": "\u6E21\u53E3\u77F3\u5C4B\u7559\u7740\u6C5F\u6E56\u524D\u8F88\u7684\u58A8\u8FF9\uFF1A\u300C\u5317\u671B\u6625\u96E8\u9738\u62F3\u697C\uFF0C\u4E1C\u907F\u9ED1\u6F6E\u65AD\u9B42\u6F29\uFF0C\u81EA\u9A7E\u5B64\u821F\u8005\u53EF\u5728\u6B64\u907F\u98CE\u6574\u5E06\u3002\u300D",
      en: 'Brush-note on the cove hut: "North lies Chunyu\u2019s Hegemon-Fist Hall, east the Soul-Severing whirlpools\u2014lone captains shelter safe within Sheran Cove."'
    }
  ]
};
var SEA_WONDERS = [
  {
    id: "wonder_golden_buoy",
    kind: "golden_buoy",
    name: {
      "zh-TW": "\u91D1\u9F0E\u842C\u5546\u53E4\u71C8\u5854",
      "zh-CN": "\u91D1\u9F0E\u4E07\u5546\u53E4\u706F\u5854",
      en: "Ancient Golden-Tripod Sea Beacon"
    },
    region: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u30FB\u91D1\u9F0E\u6771\u5916\u6D77",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u30FB\u91D1\u9F0E\u4E1C\u5916\u6D77",
      en: "Merchant Republic \u2014 East Jinding Waters"
    },
    lore: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u7ACB\u570B\u521D\u5E74\u6240\u9444\u7684\u5DE8\u578B\u9752\u9285\u4E09\u8DB3\u9F0E\u71C8\u6A19\uFF0C\u9802\u7AEF\u9577\u660E\u7409\u7483\u706B\u70BA\u842C\u570B\u5546\u8239\u6307\u5F15\u91D1\u9F0E\u65B9\u5B54\u5167\u6D77\u7684\u6B78\u822A\u4E4B\u8DEF\u3002",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u7ACB\u56FD\u521D\u5E74\u6240\u94F8\u7684\u5DE8\u578B\u9752\u94DC\u4E09\u8DB3\u9F0E\u706F\u6807\uFF0C\u9876\u7AEF\u957F\u660E\u7409\u7483\u706B\u4E3A\u4E07\u56FD\u5546\u8239\u6307\u5F15\u91D1\u9F0E\u65B9\u5B54\u5185\u6D77\u7684\u5F52\u822A\u4E4B\u8DEF\u3002",
      en: "A colossal bronze tripod beacon forged at the dawn of the Merchant Republic; its undying amber flame guides ten thousand merchant sails toward Jinding\u2019s inner lagoon."
    },
    x: 1100,
    z: -400,
    discoveryRadius: 185,
    rewardSilver: 140,
    rewardNotoriety: 25,
    accentColor: 16765530
  },
  {
    id: "wonder_shuntian_arch",
    kind: "shuntian_arch",
    name: {
      "zh-TW": "\u9806\u5929\u9F8D\u9580\u77F3\u95D5",
      "zh-CN": "\u987A\u5929\u9F99\u95E8\u77F3\u9619",
      en: "Dragon-Gate Sea Monolith"
    },
    region: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u30FB\u6771\u6D77\u6F15\u904B\u6C34\u9053",
      "zh-CN": "\u987A\u5929\u738B\u671D\u30FB\u4E1C\u6D77\u6F15\u8FD0\u6C34\u9053",
      en: "Shuntian Dynasty \u2014 Eastern Canal Sea-Lane"
    },
    lore: {
      "zh-TW": "\u5169\u5EA7\u62D4\u6D77\u767E\u4E08\u7684\u76E4\u9F8D\u7384\u77F3\u5DE8\u95D5\uFF0C\u50B3\u8AAA\u9806\u5929\u958B\u570B\u6C34\u5E2B\u66FE\u65BC\u6B64\u796D\u6D77\u5B9A\u9F0E\uFF0C\u51E1\u7A7F\u95D5\u800C\u904E\u7684\u6F15\u8239\u7686\u5949\u70BA\u5F97\u5929\u5E87\u4F51\u3002",
      "zh-CN": "\u4E24\u5EA7\u62D4\u6D77\u767E\u4E08\u7684\u76D8\u9F99\u7384\u77F3\u5DE8\u9619\uFF0C\u4F20\u8BF4\u987A\u5929\u5F00\u56FD\u6C34\u5E08\u66FE\u4E8E\u6B64\u796D\u6D77\u5B9A\u9F0E\uFF0C\u51E1\u7A7F\u9619\u800C\u8FC7\u7684\u6F15\u8239\u7686\u5949\u4E3A\u5F97\u5929\u5E87\u4F51\u3002",
      en: "Twin dragon-carved basalt monoliths rising sheer from the waves where Shuntian\u2019s founding armada offered sea-sacrifices; grain barges passing beneath still sound bells for luck."
    },
    x: 2800,
    z: -3400,
    discoveryRadius: 185,
    rewardSilver: 170,
    rewardNotoriety: 30,
    accentColor: 16762980
  },
  {
    id: "wonder_jade_torii",
    kind: "jade_torii",
    name: {
      "zh-TW": "\u6708\u51FA\u6C89\u6D77\u6731\u96C0\u9CE5\u5C45",
      "zh-CN": "\u6708\u51FA\u6C89\u6D77\u6731\u96C0\u9E1F\u5C45",
      en: "Sunken Vermilion Torii"
    },
    region: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u30FB\u6708\u4EAC\u8FD1\u6D77",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u30FB\u6708\u4EAC\u8FD1\u6D77",
      en: "Moonrise Empire \u2014 Tsukikyo Outer Shoals"
    },
    lore: {
      "zh-TW": "\u534A\u6D78\u65BC\u78A7\u6CE2\u4E4B\u4E2D\u7684\u53E4\u6731\u6F06\u9CE5\u5C45\u8207\u7389\u77F3\u71C8\u7C60\uFF0C\u6F6E\u6C50\u6F32\u843D\u9593\u6620\u51FA\u6731\u96C0\u7FBD\u5149\uFF0C\u70BA\u5F71\u6708\u6D3E\u8207\u6708\u4EAC\u6C34\u624B\u4E16\u4EE3\u656C\u5949\u7684\u6D77\u795E\u9580\u6249\u3002",
      "zh-CN": "\u534A\u6D78\u4E8E\u78A7\u6CE2\u4E4B\u4E2D\u7684\u53E4\u6731\u6F06\u9E1F\u5C45\u4E0E\u7389\u77F3\u706F\u7B3C\uFF0C\u6F6E\u6C50\u6DA8\u843D\u95F4\u6620\u51FA\u6731\u96C0\u7FBD\u5149\uFF0C\u4E3A\u5F71\u6708\u6D3E\u4E0E\u6708\u4EAC\u6C34\u624B\u4E16\u4EE3\u656C\u5949\u7684\u6D77\u795E\u95E8\u6249\u3002",
      en: "An ancient vermilion torii standing half-submerged amid jade tide-lanterns; Tsukikyo mariners and Shadow-Moon adepts revere it as the sea-gate of the Vermilion Bird."
    },
    x: 5186,
    z: -386,
    discoveryRadius: 185,
    rewardSilver: 180,
    rewardNotoriety: 32,
    accentColor: 16736839
  },
  {
    id: "wonder_frost_spire",
    kind: "frost_spire",
    name: {
      "zh-TW": "\u5317\u6E9F\u7384\u51B0\u6975\u5149\u5854",
      "zh-CN": "\u5317\u6E9F\u7384\u51B0\u6781\u5149\u5854",
      en: "Boreal Aurora Frost Spire"
    },
    region: {
      "zh-TW": "\u9756\u5317\u5BD2\u6D77\u30FB\u6975\u6DF5\u51B0\u7DDA",
      "zh-CN": "\u9756\u5317\u5BD2\u6D77\u30FB\u6781\u6E0A\u51B0\u7EBF",
      en: "Northern Coalition \u2014 Boreal Ice Frontier"
    },
    lore: {
      "zh-TW": "\u77D7\u7ACB\u65BC\u5317\u6E9F\u5BD2\u6D41\u4E4B\u4E2D\u7684\u842C\u5E74\u7384\u51B0\u5C16\u5854\uFF0C\u5854\u5C16\u5E38\u5E74\u6298\u5C04\u9752\u85CD\u6975\u5149\uFF0C\u76F8\u50B3\u5167\u5C01\u53E4\u5996\u6B98\u6838\uFF0C\u9023\u9756\u5317\u806F\u8ECD\u4EA6\u5217\u70BA\u91CD\u96AA\u5947\u5883\u3002",
      "zh-CN": "\u77D7\u7ACB\u4E8E\u5317\u6E9F\u5BD2\u6D41\u4E4B\u4E2D\u7684\u4E07\u5E74\u7384\u51B0\u5C16\u5854\uFF0C\u5854\u5C16\u5E38\u5E74\u6298\u5C04\u9752\u84DD\u6781\u5149\uFF0C\u76F8\u4F20\u5185\u5C01\u53E4\u5996\u6B8B\u6838\uFF0C\u8FDE\u9756\u5317\u8054\u519B\u4EA6\u5217\u4E3A\u91CD\u9669\u5947\u5883\u3002",
      en: "An ageless spire of glacial crystal rising from the northern current, refracting cerulean auroras around a sealed demon core charted only by the boldest Coalition captains."
    },
    x: -2200,
    z: -6800,
    discoveryRadius: 190,
    rewardSilver: 220,
    rewardNotoriety: 40,
    rewardDemonCores: 1,
    accentColor: 6222591
  },
  {
    id: "wonder_sunken_galleon",
    kind: "sunken_galleon",
    name: {
      "zh-TW": "\u9ED1\u6F6E\u5E7D\u9748\u5BF6\u8239\u9AB8",
      "zh-CN": "\u9ED1\u6F6E\u5E7D\u7075\u5B9D\u8239\u9AB8",
      en: "Phantom Treasure Wreck"
    },
    region: {
      "zh-TW": "\u9ED1\u6F6E\u6D77\u57DF\u30FB\u65B7\u9B42\u6697\u7901",
      "zh-CN": "\u9ED1\u6F6E\u6D77\u57DF\u30FB\u65AD\u9B42\u6697\u7901",
      en: "Blacktide Reaches \u2014 Soul-Severing Shoals"
    },
    lore: {
      "zh-TW": "\u4E00\u8258\u659C\u63D2\u6697\u7901\u7684\u820A\u671D\u4E03\u6845\u5DE8\u578B\u5BF6\u8239\u6B98\u9AB8\uFF0C\u591C\u9727\u8D77\u6642\u8239\u9AA8\u6CDB\u8D77\u78A7\u7DA0\u78F7\u706B\uFF0C\u6D77\u76DC\u738B\u76DF\u76F8\u50B3\u5176\u8259\u5E95\u4ECD\u85CF\u8457\u5931\u843D\u7684\u56DB\u6D77\u9280\u7968\u3002",
      "zh-CN": "\u4E00\u8258\u659C\u63D2\u6697\u7901\u7684\u65E7\u671D\u4E03\u6845\u5DE8\u578B\u5B9D\u8239\u6B8B\u9AB8\uFF0C\u591C\u96FE\u8D77\u65F6\u8239\u9AA8\u6CDB\u8D77\u78A7\u7EFF\u78F7\u706B\uFF0C\u6D77\u76D7\u738B\u76DF\u76F8\u4F20\u5176\u8231\u5E95\u4ECD\u85CF\u7740\u5931\u843D\u7684\u56DB\u6D77\u94F6\u7968\u3002",
      en: "The tilted ribs of a seven-masted ancient treasure galleon glowing with emerald sea-fire in the mist; Blacktide corsairs swear lost imperial bullion still rests beneath her keel."
    },
    x: -5600,
    z: 4800,
    discoveryRadius: 185,
    rewardSilver: 200,
    rewardNotoriety: 36,
    accentColor: 4126120
  },
  {
    id: "wonder_coral_atoll",
    kind: "coral_atoll",
    name: {
      "zh-TW": "\u6625\u96E8\u73CA\u745A\u7409\u7483\u7901",
      "zh-CN": "\u6625\u96E8\u73CA\u745A\u7409\u7483\u7901",
      en: "Luminous Coral Atoll"
    },
    region: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u30FB\u6771\u5357\u6625\u96E8\u6696\u6D77",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u30FB\u4E1C\u5357\u6625\u96E8\u6696\u6D77",
      en: "Changfeng Republic \u2014 Southeast Warm Current"
    },
    lore: {
      "zh-TW": "\u7531\u842C\u5E74\u7DCB\u7D05\u73CA\u745A\u8207\u591C\u5149\u8C9D\u85FB\u7E54\u5C31\u7684\u74B0\u72C0\u7409\u7483\u7901\u7FA4\uFF0C\u6D77\u6C34\u6F84\u6F88\u5982\u93E1\uFF0C\u76DB\u7522\u73CD\u7A00\u5357\u73E0\u8207\u5165\u85E5\u9748\u85FB\uFF0C\u88AB\u8B7D\u70BA\u5357\u6D0B\u6700\u7F8E\u5947\u666F\u3002",
      "zh-CN": "\u7531\u4E07\u5E74\u7EEF\u7EA2\u73CA\u745A\u4E0E\u591C\u5149\u8D1D\u85FB\u7EC7\u5C31\u7684\u73AF\u72B6\u7409\u7483\u7901\u7FA4\uFF0C\u6D77\u6C34\u6F84\u6F88\u5982\u955C\uFF0C\u76DB\u4EA7\u73CD\u7A00\u5357\u73E0\u4E0E\u5165\u836F\u7075\u85FB\uFF0C\u88AB\u8A89\u4E3A\u5357\u6D0B\u6700\u7F8E\u5947\u666F\u3002",
      en: "A ring of rose-crimson coral and bioluminescent reefs bathed in Changfeng\u2019s warm current\u2014famed across the southern seas for translucent waters and rare medicinal pearls."
    },
    x: 5200,
    z: 5200,
    discoveryRadius: 185,
    rewardSilver: 180,
    rewardNotoriety: 32,
    accentColor: 16744118
  },
  {
    id: "wonder_sword_pillar",
    kind: "sword_pillar",
    name: {
      "zh-TW": "\u528D\u6F6E\u53E4\u528D\u585A",
      "zh-CN": "\u5251\u6F6E\u53E4\u5251\u51A2",
      en: "Ancient Sword-Tide Stele"
    },
    region: {
      "zh-TW": "\u897F\u6D77\u6975\u6F6E\u30FB\u53E4\u528D\u6D77\u57DF",
      "zh-CN": "\u897F\u6D77\u6781\u6F6E\u30FB\u53E4\u5251\u6D77\u57DF",
      en: "Western Myriad Sea \u2014 Sword-Tide Expanse"
    },
    lore: {
      "zh-TW": "\u5B64\u7ACB\u65BC\u72C2\u6FE4\u4E4B\u4E2D\u7684\u5DE8\u578B\u77F3\u528D\u7891\u6797\uFF0C\u7891\u8EAB\u63D2\u6EFF\u767E\u5E74\u524D\u56DB\u6D77\u528D\u4FEE\u907A\u7559\u7684\u7384\u9435\u540D\u528D\uFF0C\u6BCF\u9022\u98A8\u6D6A\u4FBF\u9F4A\u8072\u9F8D\u541F\u9707\u5FB9\u6D77\u5929\u3002",
      "zh-CN": "\u5B64\u7ACB\u4E8E\u72C2\u6D9B\u4E4B\u4E2D\u7684\u5DE8\u578B\u77F3\u5251\u7891\u6797\uFF0C\u7891\u8EAB\u63D2\u6EE1\u767E\u5E74\u524D\u56DB\u6D77\u5251\u4FEE\u9057\u7559\u7684\u7384\u94C1\u540D\u5251\uFF0C\u6BCF\u9022\u98CE\u6D6A\u4FBF\u9F50\u58F0\u9F99\u541F\u9707\u5F7B\u6D77\u5929\u3002",
      en: "A sea-carved monolith bristling with black-iron blades left by wandering sword-masters of a bygone era; whenever gales rise, the stone stele rings like a chorus of drawn steel."
    },
    x: -7400,
    z: -1600,
    discoveryRadius: 185,
    rewardSilver: 210,
    rewardNotoriety: 38,
    accentColor: 16769146
  },
  {
    id: "wonder_abyssal_arch",
    kind: "abyssal_arch",
    name: {
      "zh-TW": "\u6EC4\u6D77\u7384\u9F8D\u9AA8\u9580",
      "zh-CN": "\u6CA7\u6D77\u7384\u9F99\u9AA8\u95E8",
      en: "Leviathan Rib-Arch"
    },
    region: {
      "zh-TW": "\u897F\u5357\u6DF1\u6D77\u30FB\u7384\u86DF\u6D77\u6E9D",
      "zh-CN": "\u897F\u5357\u6DF1\u6D77\u30FB\u7384\u86DF\u6D77\u6C9F",
      en: "Southwest Abyssal Trench \u2014 Serpent Waters"
    },
    lore: {
      "zh-TW": "\u7531\u592A\u53E4\u6EC4\u6D77\u5DE8\u9F8D\u907A\u9AB8\u5316\u6210\u7684\u62F1\u5F62\u5DE8\u9AA8\u6D77\u9580\uFF0C\u6DF1\u9752\u9748\u9727\u7E5A\u7E5E\u5176\u9593\uFF0C\u64DA\u8AAA\u552F\u6709\u8DE8\u8D8A\u6B64\u9AA8\u9580\u7684\u8239\u9577\u65B9\u80FD\u7ABA\u898B\u842C\u6D0B\u6975\u6DF5\u4E4B\u79D8\u3002",
      "zh-CN": "\u7531\u592A\u53E4\u6CA7\u6D77\u5DE8\u9F99\u9057\u9AB8\u5316\u6210\u7684\u62F1\u5F62\u5DE8\u9AA8\u6D77\u95E8\uFF0C\u6DF1\u9752\u7075\u96FE\u7F2D\u7ED5\u5176\u95F4\uFF0C\u636E\u8BF4\u552F\u6709\u8DE8\u8D8A\u6B64\u9AA8\u95E8\u7684\u8239\u957F\u65B9\u80FD\u7AA5\u89C1\u4E07\u6D0B\u6781\u6E0A\u4E4B\u79D8\u3002",
      en: "An immense sea-arch formed from the fossilized ribs of a primordial leviathan, wreathed in teal abyssal mist\u2014crossing beneath it is a rite of passage for true sea-legends."
    },
    x: -1800,
    z: 6400,
    discoveryRadius: 190,
    rewardSilver: 240,
    rewardNotoriety: 45,
    rewardDemonCores: 1,
    accentColor: 3732952
  }
];
var SEA_WONDER_BY_ID = Object.fromEntries(
  SEA_WONDERS.map((wonder) => [wonder.id, wonder])
);
var TREASURE_MAP_COST = 80;
var TREASURE_MAP_POOL = [
  {
    id: "tmap_jinding_vault",
    rarity: "rare",
    name: {
      "zh-TW": "\u91D1\u9F0E\u6C88\u9280\u5546\u8239\u5BC6\u5323",
      "zh-CN": "\u91D1\u9F0E\u6C89\u94F6\u5546\u8239\u5BC6\u5323",
      en: "Jinding Sunken Bullion Coffer"
    },
    clue: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u91D1\u9F0E\u5CF6\u4EE5\u6771\u6DF1\u6C34\u822A\u9053\uFF0C\u6614\u5E74\u9322\u80FD\u901A\u795E\u6D3E\u8B77\u9280\u5FEB\u8239\u9047\u66B4\u98A8\u6C89\u6C92\u65BC\u6B64\u3002",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u91D1\u9F0E\u5C9B\u4EE5\u4E1C\u6DF1\u6C34\u822A\u9053\uFF0C\u6614\u5E74\u94B1\u80FD\u901A\u795E\u6D3E\u62A4\u94F6\u5FEB\u8239\u9047\u66B4\u98CE\u6C89\u6CA1\u4E8E\u6B64\u3002",
      en: "East of Jinding Island in open Merchant Republic waters, where a Coin-Transcendent silver packet sank in a squall."
    },
    x: 1450,
    z: 320,
    rewardSilver: 240,
    rewardNotoriety: 28
  },
  {
    id: "tmap_shuntian_seal",
    rarity: "rare",
    name: {
      "zh-TW": "\u9806\u5929\u93AE\u6D77\u5C07\u8ECD\u5370",
      "zh-CN": "\u987A\u5929\u9547\u6D77\u5C06\u519B\u5370",
      en: "Shuntian Sea-Calming General\u2019s Seal"
    },
    clue: {
      "zh-TW": "\u9806\u5929\u738B\u671D\u6771\u5317\u6F15\u904B\u5916\u6D0B\uFF0C\u524D\u671D\u5B9A\u6D77\u6C34\u5E2B\u6C89\u8266\u907A\u843D\u7684\u8D64\u91D1\u864E\u7B26\u8207\u8ECD\u9909\u7BB1\u3002",
      "zh-CN": "\u987A\u5929\u738B\u671D\u4E1C\u5317\u6F15\u8FD0\u5916\u6D0B\uFF0C\u524D\u671D\u5B9A\u6D77\u6C34\u5E08\u6C89\u8230\u9057\u843D\u7684\u8D64\u91D1\u864E\u7B26\u4E0E\u519B\u9977\u7BB1\u3002",
      en: "Northeast along Shuntian\u2019s outer grain lane\u2014an imperial bronze-gold command seal lost with an old war junk."
    },
    x: 3350,
    z: -2600,
    rewardSilver: 280,
    rewardNotoriety: 32
  },
  {
    id: "tmap_moonrise_blade",
    rarity: "epic",
    name: {
      "zh-TW": "\u6708\u51FA\u6AFB\u9B42\u79D8\u5200\u7BB1",
      "zh-CN": "\u6708\u51FA\u6A31\u9B42\u79D8\u5200\u7BB1",
      en: "Moonrise Sakura-Soul Blade Chest"
    },
    clue: {
      "zh-TW": "\u6708\u51FA\u5E1D\u570B\u6708\u4EAC\u6771\u5317\u78A7\u6CE2\u4E4B\u4E0B\uFF0C\u5F71\u6708\u6D3E\u79D8\u85CF\u540D\u5200\u8207\u9280\u898B\u5C71\u8CA2\u9280\u6C89\u65BC\u6AFB\u6F6E\u7901\u5916\u3002",
      "zh-CN": "\u6708\u51FA\u5E1D\u56FD\u6708\u4EAC\u4E1C\u5317\u78A7\u6CE2\u4E4B\u4E0B\uFF0C\u5F71\u6708\u6D3E\u79D8\u85CF\u540D\u5200\u4E0E\u94F6\u89C1\u5C71\u8D21\u94F6\u6C89\u4E8E\u6A31\u6F6E\u7901\u5916\u3002",
      en: "Northeast of Tsukikyo beneath the sakura current\u2014a Shadow-Moon lacquer chest of master blades and tribute silver."
    },
    x: 5700,
    z: -900,
    rewardSilver: 360,
    rewardNotoriety: 42,
    rewardDemonCores: 1
  },
  {
    id: "tmap_spring_powder",
    rarity: "rare",
    name: {
      "zh-TW": "\u6625\u96E8\u8D64\u7130\u706B\u85E5\u5716\u8B5C",
      "zh-CN": "\u6625\u96E8\u8D64\u7130\u706B\u836F\u56FE\u8C31",
      en: "Chunyu Crimson-Flame Ordnance Folio"
    },
    clue: {
      "zh-TW": "\u9577\u5CF0\u6C11\u570B\u6771\u5357\u6625\u96E8\u6696\u6D77\uFF0C\u9739\u9742\u5802\u88DD\u904B\u79D8\u88FD\u8D64\u7130\u706B\u85E5\u8207\u6A5F\u95DC\u5716\u7D19\u7684\u93E2\u8239\u6B98\u5740\u3002",
      "zh-CN": "\u957F\u5CF0\u6C11\u56FD\u4E1C\u5357\u6625\u96E8\u6696\u6D77\uFF0C\u9739\u96F3\u5802\u88C5\u8FD0\u79D8\u5236\u8D64\u7130\u706B\u836F\u4E0E\u673A\u5173\u56FE\u7EB8\u7684\u9556\u8239\u6B8B\u5740\u3002",
      en: "In Changfeng\u2019s warm southeastern sea, where a Thunderbolt Hall ordnance brig went down with sealed blueprints."
    },
    x: 4700,
    z: 4400,
    rewardSilver: 290,
    rewardNotoriety: 34
  },
  {
    id: "tmap_blacktide_hoard",
    rarity: "epic",
    name: {
      "zh-TW": "\u9ED1\u6F6E\u96D9\u738B\u6697\u7901\u5BF6\u5EAB",
      "zh-CN": "\u9ED1\u6F6E\u53CC\u738B\u6697\u7901\u5B9D\u5E93",
      en: "Blacktide Twin-Kings Reef Hoard"
    },
    clue: {
      "zh-TW": "\u897F\u5357\u9ED1\u6F6E\u6D77\u57DF\u65B7\u9B42\u6697\u7901\u5916\u7DE3\uFF0C\u6D77\u76DC\u738B\u76DF\u96D9\u738B\u5BC6\u85CF\u7684\u6436\u63A0\u5B98\u9280\u8207\u7384\u5996\u6230\u5229\u5323\u3002",
      "zh-CN": "\u897F\u5357\u9ED1\u6F6E\u6D77\u57DF\u65AD\u9B42\u6697\u7901\u5916\u7F18\uFF0C\u6D77\u76D7\u738B\u76DF\u53CC\u738B\u5BC6\u85CF\u7684\u62A2\u63A0\u5B98\u94F6\u4E0E\u7384\u5996\u6218\u5229\u5323\u3002",
      en: "On the fringe of Blacktide\u2019s Soul-Severing shoals\u2014a sunken pirate-king cache of imperial bullion and demon spoils."
    },
    x: -4900,
    z: 4200,
    rewardSilver: 420,
    rewardNotoriety: 48,
    rewardDemonCores: 1
  },
  {
    id: "tmap_sword_relic",
    rarity: "epic",
    name: {
      "zh-TW": "\u528D\u6F6E\u53E4\u5B97\u79D8\u528D\u5323",
      "zh-CN": "\u5251\u6F6E\u53E4\u5B97\u79D8\u5251\u5323",
      en: "Sword-Tide Ancient Sect Reliquary"
    },
    clue: {
      "zh-TW": "\u897F\u6D77\u6975\u6F6E\u53E4\u528D\u6D77\u57DF\u6DF1\u8655\uFF0C\u8700\u5C71\u5148\u8CE2\u93AE\u6D77\u65AC\u5996\u5F8C\u5C01\u5B58\u65BC\u6D77\u5E95\u77F3\u9F95\u7684\u7384\u9435\u528D\u5323\u3002",
      "zh-CN": "\u897F\u6D77\u6781\u6F6E\u53E4\u5251\u6D77\u57DF\u6DF1\u5904\uFF0C\u8700\u5C71\u5148\u8D24\u9547\u6D77\u65A9\u5996\u540E\u5C01\u5B58\u4E8E\u6D77\u5E95\u77F3\u9F9B\u7684\u7384\u94C1\u5251\u5323\u3002",
      en: "Deep in the western Sword-Tide expanse\u2014a black-iron Shushan sword reliquary sealed after an ancient demon purge."
    },
    x: -6800,
    z: -900,
    rewardSilver: 400,
    rewardNotoriety: 45,
    rewardDemonCores: 1
  },
  {
    id: "tmap_boreal_crystal",
    rarity: "legendary",
    name: {
      "zh-TW": "\u5317\u6E9F\u51B0\u9AD3\u7384\u6676\u5EAB",
      "zh-CN": "\u5317\u6E9F\u51B0\u9AD3\u7384\u6676\u5E93",
      en: "Boreal Glacial-Marrow Crystal Vault"
    },
    clue: {
      "zh-TW": "\u9756\u5317\u5BD2\u6D77\u6975\u6DF5\u51B0\u7DDA\u4E4B\u4E0B\uFF0C\u6C89\u6C92\u8457\u6EFF\u8F09\u5BD2\u5317\u7384\u6676\u8207\u96D9\u679A\u7D14\u5316\u5996\u6838\u7684\u806F\u8ECD\u7834\u51B0\u5BF6\u8266\uFF01",
      "zh-CN": "\u9756\u5317\u5BD2\u6D77\u6781\u6E0A\u51B0\u7EBF\u4E4B\u4E0B\uFF0C\u6C89\u6CA1\u7740\u6EE1\u8F7D\u5BD2\u5317\u7384\u6676\u4E0E\u53CC\u679A\u7EAF\u5316\u5996\u6838\u7684\u8054\u519B\u7834\u51B0\u5B9D\u8230\uFF01",
      en: "Beneath the northern Boreal ice line lies a wrecked Coalition icebreaker packed with glacial crystals and twin Demon Cores!"
    },
    x: -1600,
    z: -6200,
    rewardSilver: 520,
    rewardNotoriety: 60,
    rewardDemonCores: 2
  },
  {
    id: "tmap_abyssal_crown",
    rarity: "legendary",
    name: {
      "zh-TW": "\u6EC4\u6D77\u53E4\u738B\u6C88\u6DF5\u51A0",
      "zh-CN": "\u6CA7\u6D77\u53E4\u738B\u6C89\u6E0A\u51A0",
      en: "Abyssal Sea-King\u2019s Sunken Crown"
    },
    clue: {
      "zh-TW": "\u897F\u5357\u6DF1\u6D77\u7384\u86DF\u6D77\u6E9D\u5916\u6D0B\uFF0C\u76F8\u50B3\u592A\u53E4\u6EC4\u6D77\u9738\u4E3B\u907A\u843D\u51A0\u5195\u8207\u7A00\u4E16\u79D8\u5BF6\u65BC\u6B64\u6DF1\u6DF5\uFF01",
      "zh-CN": "\u897F\u5357\u6DF1\u6D77\u7384\u86DF\u6D77\u6C9F\u5916\u6D0B\uFF0C\u76F8\u4F20\u592A\u53E4\u6CA7\u6D77\u9738\u4E3B\u9057\u843D\u51A0\u5195\u4E0E\u7A00\u4E16\u79D8\u5B9D\u4E8E\u6B64\u6DF1\u6E0A\uFF01",
      en: "Above the southwest Abyssal Trench where the Sea Serpent prowls\u2014legend tells of a primordial Sea-King\u2019s crown resting below!"
    },
    x: -2400,
    z: 5800,
    rewardSilver: 560,
    rewardNotoriety: 65,
    rewardDemonCores: 2
  }
];
var WANTED_BOUNTY_POOL = [
  {
    id: "bounty_blacktide_tu",
    name: {
      "zh-TW": "\u5C60\u6D77",
      "zh-CN": "\u5C60\u6D77",
      en: "Tu Hai"
    },
    title: {
      "zh-TW": "\u9ED1\u6F6E\u7368\u773C\u9F8D",
      "zh-CN": "\u9ED1\u6F6E\u72EC\u773C\u9F99",
      en: "One-Eyed Dragon of Blacktide"
    },
    lore: {
      "zh-TW": "\u76E4\u8E1E\u897F\u5357\u9ED1\u6F6E\u6697\u7901\u7684\u5147\u608D\u5927\u6D77\u76DC\uFF0C\u5C62\u52AB\u91D1\u9F0E\u5546\u6703\u9280\u8239\uFF0C\u5546\u696D\u5171\u548C\u8B70\u6703\u9AD8\u61F8\u91CD\u8CDE\u901A\u7DDD\u5176\u9996\u7D1A\u3002",
      "zh-CN": "\u76D8\u8E1E\u897F\u5357\u9ED1\u6F6E\u6697\u7901\u7684\u51F6\u608D\u5927\u6D77\u76D7\uFF0C\u5C61\u52AB\u91D1\u9F0E\u5546\u4F1A\u94F6\u8239\uFF0C\u5546\u4E1A\u5171\u548C\u8BAE\u4F1A\u9AD8\u60AC\u91CD\u8D4F\u901A\u7F09\u5176\u9996\u7EA7\u3002",
      en: "A ruthless Blacktide corsair lord preying on Jinding bullion convoys; the Merchant Republic Council has posted a steep bounty on his keel."
    },
    kingdom: "republic",
    shipClass: "brigantine",
    maxHp: 300,
    martialPower: 74,
    rewardSilver: 380,
    rewardNotoriety: 45,
    rewardDemonCores: 0,
    patrolX: -4800,
    patrolZ: 4100
  },
  {
    id: "bounty_moon_onimaru",
    name: {
      "zh-TW": "\u9B3C\u4E38",
      "zh-CN": "\u9B3C\u4E38",
      en: "Onimaru"
    },
    title: {
      "zh-TW": "\u6708\u51FA\u6D6A\u4EBA\u528D\u8C6A",
      "zh-CN": "\u6708\u51FA\u6D6A\u4EBA\u5251\u8C6A",
      en: "Moonrise Ronin Blademaster"
    },
    lore: {
      "zh-TW": "\u53DB\u96E2\u6708\u51FA\u5F71\u6708\u6D3E\u7684\u6D41\u4EA1\u528D\u8C6A\uFF0C\u99D5\u8D64\u7130\u5FEB\u8266\u6A6B\u884C\u6708\u4EAC\u5916\u6D77\uFF0C\u4EE5\u51CC\u53B2\u62D4\u5200\u8853\u52AB\u63A0\u6771\u6D0B\u79D8\u5BF6\u3002",
      "zh-CN": "\u53DB\u79BB\u6708\u51FA\u5F71\u6708\u6D3E\u7684\u6D41\u4EA1\u5251\u8C6A\uFF0C\u9A7E\u8D64\u7130\u5FEB\u8230\u6A2A\u884C\u6708\u4EAC\u5916\u6D77\uFF0C\u4EE5\u51CC\u5389\u62D4\u5200\u672F\u52AB\u63A0\u4E1C\u6D0B\u79D8\u5B9D\u3002",
      en: "A renegade Shadow-Moon swordsman prowling Tsukikyo\u2019s outer waters aboard a crimson frigate, notorious for lethal deck duels."
    },
    kingdom: "moonrise",
    shipClass: "crimson_frigate",
    maxHp: 350,
    martialPower: 82,
    rewardSilver: 460,
    rewardNotoriety: 55,
    rewardDemonCores: 1,
    patrolX: 5500,
    patrolZ: -800
  },
  {
    id: "bounty_shuntian_shark",
    name: {
      "zh-TW": "\u8D64\u9C2D",
      "zh-CN": "\u8D64\u9CCD",
      en: "Crimson Fin"
    },
    title: {
      "zh-TW": "\u65B7\u9B42\u7063\u8840\u9BCA",
      "zh-CN": "\u65AD\u9B42\u6E7E\u8840\u9CA8",
      en: "Blood Shark of Soul-Severing Bay"
    },
    lore: {
      "zh-TW": "\u5C08\u52AB\u9806\u5929\u6771\u6D77\u6F15\u904B\u7CE7\u8336\u7684\u7384\u9435\u91CD\u8266\u532A\u9996\uFF0C\u7532\u5805\u7832\u731B\uFF0C\u671D\u5EF7\u6C34\u5E2B\u61F8\u8CDE\u4E94\u767E\u5169\u767D\u9280\u6349\u62FF\u3002",
      "zh-CN": "\u4E13\u52AB\u987A\u5929\u4E1C\u6D77\u6F15\u8FD0\u7CAE\u8336\u7684\u7384\u94C1\u91CD\u8230\u532A\u9996\uFF0C\u7532\u575A\u70AE\u731B\uFF0C\u671D\u5EF7\u6C34\u5E08\u60AC\u8D4F\u4E94\u767E\u4E24\u767D\u94F6\u6349\u62FF\u3002",
      en: "Armored ironclad raider terrorizing Shuntian\u2019s eastern grain lanes\u2014Imperial Admiralty offers 500 taels for his capture."
    },
    kingdom: "shuntian",
    shipClass: "ironclad",
    maxHp: 380,
    martialPower: 78,
    rewardSilver: 500,
    rewardNotoriety: 60,
    rewardDemonCores: 1,
    patrolX: 3200,
    patrolZ: -2500
  },
  {
    id: "bounty_boreal_hansha",
    name: {
      "zh-TW": "\u5BD2\u715E",
      "zh-CN": "\u5BD2\u715E",
      en: "Han Sha"
    },
    title: {
      "zh-TW": "\u5317\u6E9F\u7384\u971C\u5996\u5C07",
      "zh-CN": "\u5317\u6E9F\u7384\u971C\u5996\u5C06",
      en: "Boreal Frost-Demon Warlord"
    },
    lore: {
      "zh-TW": "\u52FE\u7D50\u5317\u6E9F\u5BD2\u5996\u7684\u53DB\u8ECD\u91CD\u8266\u5DE8\u5BC7\uFF0C\u5EA7\u8266\u8986\u6EFF\u7384\u971C\u91CD\u7532\uFF0C\u9756\u5317\u56DB\u570B\u806F\u9632\u796D\u51FA\u6700\u9AD8\u61F8\u8CDE\u8207\u96D9\u679A\u5996\u6838\u61F8\u8CDE\u3002",
      "zh-CN": "\u52FE\u7ED3\u5317\u6E9F\u5BD2\u5996\u7684\u53DB\u519B\u91CD\u8230\u5DE8\u5BC7\uFF0C\u5EA7\u8230\u8986\u6EE1\u7384\u971C\u91CD\u7532\uFF0C\u9756\u5317\u56DB\u56FD\u8054\u9632\u796D\u51FA\u6700\u9AD8\u60AC\u8D4F\u4E0E\u53CC\u679A\u5996\u6838\u60AC\u8D4F\u3002",
      en: "A frost-forged renegade dreadnought warlord allied with Boreal demons\u2014top priority warrant of the Jingbei Four-Kingdom Coalition."
    },
    kingdom: "coalition",
    shipClass: "dragon_dreadnought",
    maxHp: 440,
    martialPower: 86,
    rewardSilver: 620,
    rewardNotoriety: 75,
    rewardDemonCores: 2,
    patrolX: -1700,
    patrolZ: -6100
  }
];
var WANTED_BOUNTY_BY_ID = Object.fromEntries(
  WANTED_BOUNTY_POOL.map((b) => [b.id, b])
);
var MAX_ACTIVE_TRADE_ROUTES = 2;
var TRADE_ROUTES = [
  {
    id: "route_silk_jinding",
    name: {
      "zh-TW": "\u91D1\u9F0E\u21C4\u9752\u5DDE \u7D72\u8336\u5B98\u9053",
      "zh-CN": "\u91D1\u9F0E\u21C4\u9752\u5DDE \u4E1D\u8336\u5B98\u9053",
      en: "Jinding \u21C4 Qingzhou Silk & Tea"
    },
    desc: {
      "zh-TW": "\u81EA\u5546\u696D\u5171\u548C\u91D1\u9F0E\u5CF6\u8F09\u904B\u7CBE\u88FD\u6D77\u9E7D\u8207\u9326\u888D\u6771\u822A\u9806\u5929\u9752\u5DDE\uFF0C\u8FD4\u7A0B\u6EFF\u8F09\u96F2\u971E\u9326\u7DDE\u8207\u540D\u8336\uFF0C\u98A8\u5E73\u6D6A\u975C\u3001\u7A69\u5065\u751F\u8CA1\u3002",
      "zh-CN": "\u81EA\u5546\u4E1A\u5171\u548C\u91D1\u9F0E\u5C9B\u8F7D\u8FD0\u7CBE\u5236\u6D77\u76D0\u4E0E\u9526\u888D\u4E1C\u822A\u987A\u5929\u9752\u5DDE\uFF0C\u8FD4\u7A0B\u6EE1\u8F7D\u4E91\u971E\u9526\u7F0E\u4E0E\u540D\u8336\uFF0C\u98CE\u5E73\u6D6A\u9759\u3001\u7A33\u5065\u751F\u8D22\u3002",
      en: "Runs refined Republic sea salt east to Qingzhou and returns laden with Shuntian silk brocade and imperial tea along calm coastal lanes."
    },
    fromPortId: "jinding",
    toPortId: "qingzhou",
    kingdom: "republic",
    costSilver: 100,
    durationSec: 90,
    baseRewardSilver: 165,
    rewardNotoriety: 12,
    rewardAffinity: 5,
    rewardDemonCores: 0
  },
  {
    id: "route_sakura_moon",
    name: {
      "zh-TW": "\u6708\u4EAC\u21C4\u6625\u96E8 \u6AFB\u9152\u540D\u5200\u7DDA",
      "zh-CN": "\u6708\u4EAC\u21C4\u6625\u96E8 \u6A31\u9152\u540D\u5200\u7EBF",
      en: "Tsukikyo \u21C4 Chunyu Sake & Blades"
    },
    desc: {
      "zh-TW": "\u6A6B\u6E21\u6771\u6D0B\u5B63\u98A8\u822A\u7DDA\uFF0C\u4EE5\u6708\u4EAC\u82B1\u971E\u79D8\u91C0\u8207\u7CBE\u935B\u540D\u5200\u63DB\u53D6\u9577\u5CF0\u5357\u5DBA\u9748\u85E5\u8207\u91D1\u7802\uFF0C\u5229\u6F64\u8C50\u539A\u3002",
      "zh-CN": "\u6A2A\u6E21\u4E1C\u6D0B\u5B63\u98CE\u822A\u7EBF\uFF0C\u4EE5\u6708\u4EAC\u82B1\u971E\u79D8\u917F\u4E0E\u7CBE\u953B\u540D\u5200\u6362\u53D6\u957F\u5CF0\u5357\u5CAD\u7075\u836F\u4E0E\u91D1\u7802\uFF0C\u5229\u6DA6\u4E30\u539A\u3002",
      en: "Crosses the monsoon strait carrying Tsukikyo blossom sake and forged katana in exchange for Changfeng panacea and Jinhu gold sand."
    },
    fromPortId: "tsukikyo",
    toPortId: "chunyu",
    kingdom: "moonrise",
    costSilver: 180,
    durationSec: 120,
    baseRewardSilver: 310,
    rewardNotoriety: 18,
    rewardAffinity: 8,
    rewardDemonCores: 0
  },
  {
    id: "route_jade_spring",
    name: {
      "zh-TW": "\u6625\u96E8\u21C4\u9F8D\u5317 \u706B\u5668\u7FE1\u7FE0\u5546\u8DEF",
      "zh-CN": "\u6625\u96E8\u21C4\u9F99\u5317 \u706B\u5668\u7FE1\u7FE0\u5546\u8DEF",
      en: "Chunyu \u21C4 Longbei Jade & Powder"
    },
    desc: {
      "zh-TW": "\u7531\u9577\u5CF0\u6C11\u570B\u6625\u96E8\u57CE\u62BC\u904B\u9739\u9742\u706B\u85E5\u6750\u8207\u5357\u5DBA\u7FE1\u7FE0\u5317\u4E0A\u9806\u5929\u7687\u90FD\u9F8D\u5317\u57CE\uFF0C\u56DE\u7A0B\u627F\u8CFC\u91DC\u5C71\u7384\u9435\u8207\u53E4\u7AAF\u74F7\u5668\u3002",
      "zh-CN": "\u7531\u957F\u5CF0\u6C11\u56FD\u6625\u96E8\u57CE\u62BC\u8FD0\u9739\u96F3\u706B\u836F\u6750\u4E0E\u5357\u5CAD\u7FE1\u7FE0\u5317\u4E0A\u987A\u5929\u7687\u90FD\u9F99\u5317\u57CE\uFF0C\u56DE\u7A0B\u627F\u8D2D\u91DC\u5C71\u7384\u94C1\u4E0E\u53E4\u7A91\u74F7\u5668\u3002",
      en: "Convoys Changfeng thunder-powder and southern jade north to Longbei, returning with Fushan black iron and royal kiln porcelain."
    },
    fromPortId: "chunyu",
    toPortId: "longbei",
    kingdom: "changfeng",
    costSilver: 260,
    durationSec: 150,
    baseRewardSilver: 460,
    rewardNotoriety: 24,
    rewardAffinity: 10,
    rewardDemonCores: 0
  },
  {
    id: "route_boreal_iron",
    name: {
      "zh-TW": "\u9756\u5317\u21C4\u9ED1\u6F6E \u7384\u9435\u79D8\u85E5\u9060\u822A",
      "zh-CN": "\u9756\u5317\u21C4\u9ED1\u6F6E \u7384\u94C1\u79D8\u836F\u8FDC\u822A",
      en: "Jingbei \u21C4 Blacktide Boreal Iron"
    },
    desc: {
      "zh-TW": "\u7E31\u8CAB\u842C\u6D0B\u5357\u5317\u6975\u7DDA\u7684\u96AA\u5CFB\u9060\u6D0B\u5546\u968A\uFF1A\u5317\u9001\u9748\u85E5\u7384\u9435\u8D74\u9756\u5317\u6297\u5996\u524D\u7DDA\uFF0C\u5357\u8FD4\u9ED1\u6F6E\u6613\u5F97\u73CD\u7A00\u5BD2\u5317\u5996\u6838\u8207\u5357\u73E0\uFF01",
      "zh-CN": "\u7EB5\u8D2F\u4E07\u6D0B\u5357\u5317\u6781\u7EBF\u7684\u9669\u5CFB\u8FDC\u6D0B\u5546\u961F\uFF1A\u5317\u9001\u7075\u836F\u7384\u94C1\u8D74\u9756\u5317\u6297\u5996\u524D\u7EBF\uFF0C\u5357\u8FD4\u9ED1\u6F6E\u6613\u5F97\u73CD\u7A00\u5BD2\u5317\u5996\u6838\u4E0E\u5357\u73E0\uFF01",
      en: "A daring pole-to-reef expedition supplying Jingbei\u2019s anti-demon front with iron and elixirs, returning from Blacktide with high bullion and a Northern Demon Core."
    },
    fromPortId: "jingbei",
    toPortId: "blacktide",
    kingdom: "coalition",
    costSilver: 360,
    durationSec: 180,
    baseRewardSilver: 660,
    rewardNotoriety: 35,
    rewardAffinity: 12,
    rewardDemonCores: 1
  }
];
var TRADE_ROUTE_BY_ID = Object.fromEntries(
  TRADE_ROUTES.map((r) => [r.id, r])
);
var CAPTAIN_TITLES = [
  {
    id: "title_first_sail",
    icon: "\u{1F30A}",
    name: {
      "zh-TW": "\u521D\u5165\u842C\u6D0B",
      "zh-CN": "\u521D\u5165\u4E07\u6D0B",
      en: "First Voyage"
    },
    desc: {
      "zh-TW": "\u555F\u5E06\u96E2\u958B\u91D1\u9F0E\u5167\u6D77\uFF0C\u8E0F\u4E0A\u5C6C\u65BC\u81EA\u5DF1\u7684\u842C\u6D0B\u5927\u822A\u6D77\u5F81\u9014\u3002",
      "zh-CN": "\u542F\u5E06\u79BB\u5F00\u91D1\u9F0E\u5185\u6D77\uFF0C\u8E0F\u4E0A\u5C5E\u4E8E\u81EA\u5DF1\u7684\u4E07\u6D0B\u5927\u822A\u6D77\u5F81\u9014\u3002",
      en: "Set sail across the Myriad Seas and log your first port of call."
    },
    reqKind: "ports_visited",
    reqTarget: 1,
    rewardSilver: 60,
    rewardNotoriety: 10
  },
  {
    id: "title_tycoon",
    icon: "\u{1F4B0}",
    name: {
      "zh-TW": "\u91D1\u9F0E\u5927\u5546\u8CC8",
      "zh-CN": "\u91D1\u9F0E\u5927\u5546\u8D3E",
      en: "Golden Tycoon"
    },
    desc: {
      "zh-TW": "\u5EAB\u9280\u7D2F\u7A4D\u9054 1,000 \u5169\uFF0C\u6216\u5B8C\u6210\u81F3\u5C11 1 \u8D9F\u81EA\u4E3B\u9060\u6D0B\u5546\u968A\u822A\u884C\u3002",
      "zh-CN": "\u5E93\u94F6\u7D2F\u79EF\u8FBE 1,000 \u4E24\uFF0C\u6216\u5B8C\u6210\u81F3\u5C11 1 \u8D9F\u81EA\u4E3B\u8FDC\u6D0B\u5546\u961F\u822A\u884C\u3002",
      en: "Amass 1,000 taels in your treasury or complete at least 1 autonomous trade convoy."
    },
    reqKind: "treasury_or_convoy",
    reqTarget: 1e3,
    rewardSilver: 120,
    rewardNotoriety: 20
  },
  {
    id: "title_patron",
    icon: "\u{1F451}",
    name: {
      "zh-TW": "\u56DB\u6D77\u5546\u4E3B",
      "zh-CN": "\u56DB\u6D77\u5546\u4E3B",
      en: "Port Patron"
    },
    desc: {
      "zh-TW": "\u65BC\u842C\u6D0B\u5404\u6E2F\u7D2F\u8A08\u5546\u696D\u6295\u8CC7\u9054 5 \u7D1A\uFF0C\u5750\u64C1\u56DB\u6D77\u5546\u9053\u5206\u7D05\u3002",
      "zh-CN": "\u4E8E\u4E07\u6D0B\u5404\u6E2F\u7D2F\u8BA1\u5546\u4E1A\u6295\u8D44\u8FBE 5 \u7EA7\uFF0C\u5750\u62E5\u56DB\u6D77\u5546\u9053\u5206\u7EA2\u3002",
      en: "Reach 5 total port commercial investment levels across the Myriad Seas."
    },
    reqKind: "total_invest",
    reqTarget: 5,
    rewardSilver: 200,
    rewardNotoriety: 30
  },
  {
    id: "title_explorer",
    icon: "\u{1F52D}",
    name: {
      "zh-TW": "\u842C\u6D0B\u5927\u63A2\u96AA\u5BB6",
      "zh-CN": "\u4E07\u6D0B\u5927\u63A2\u9669\u5BB6",
      en: "Grand Explorer"
    },
    desc: {
      "zh-TW": "\u89AA\u8EAB\u822A\u62B5\u4E26\u767C\u73FE\u81F3\u5C11 4 \u5EA7\u842C\u6D0B\u6D77\u4E0A\u5947\u89C0\u79D8\u5883\u3002",
      "zh-CN": "\u4EB2\u8EAB\u822A\u62B5\u5E76\u53D1\u73B0\u81F3\u5C11 4 \u5EA7\u4E07\u6D0B\u6D77\u4E0A\u5947\u89C2\u79D8\u5883\u3002",
      en: "Chart and discover at least 4 canonical Sea Wonders across Fantatopia."
    },
    reqKind: "wonders_min",
    reqTarget: 4,
    rewardSilver: 220,
    rewardNotoriety: 35
  },
  {
    id: "title_treasure_hunter",
    icon: "\u{1F5FA}\uFE0F",
    name: {
      "zh-TW": "\u5C0B\u5BF6\u8239\u9577",
      "zh-CN": "\u5BFB\u5B9D\u8239\u957F",
      en: "Treasure Hunter"
    },
    desc: {
      "zh-TW": "\u4F9D\u5FAA\u85CF\u5BF6\u5716\u7DDA\u7D22\uFF0C\u6210\u529F\u6253\u6488\u81F3\u5C11 1 \u8655\u9060\u6D0B\u79D8\u5BF6\u6C89\u8239\u3002",
      "zh-CN": "\u4F9D\u5FAA\u85CF\u5B9D\u56FE\u7EBF\u7D22\uFF0C\u6210\u529F\u6253\u635E\u81F3\u5C11 1 \u5904\u8FDC\u6D0B\u79D8\u5B9D\u6C89\u8239\u3002",
      en: "Follow a treasure chart and salvage at least 1 sunken ocean hoard."
    },
    reqKind: "treasures_min",
    reqTarget: 1,
    rewardSilver: 150,
    rewardNotoriety: 25
  },
  {
    id: "title_officer_lord",
    icon: "\u{1F396}\uFE0F",
    name: {
      "zh-TW": "\u7FA4\u82F1\u8588\u8403",
      "zh-CN": "\u7FA4\u82F1\u835F\u8403",
      en: "Commander of Heroes"
    },
    desc: {
      "zh-TW": "\u5EF6\u652C\u56DB\u570B\u82F1\u5091\uFF0C\u9EBE\u4E0B\u62DB\u52DF\u81F3\u5C11 5 \u540D\u842C\u6D0B\u822A\u6D77\u58EB\u3002",
      "zh-CN": "\u5EF6\u63FD\u56DB\u56FD\u82F1\u6770\uFF0C\u9EBE\u4E0B\u62DB\u52DF\u81F3\u5C11 5 \u540D\u4E07\u6D0B\u822A\u6D77\u58EB\u3002",
      en: "Recruit at least 5 naval officers from across the Four Kingdoms into your roster."
    },
    reqKind: "officers_min",
    reqTarget: 5,
    rewardSilver: 180,
    rewardNotoriety: 30
  },
  {
    id: "title_armada",
    icon: "\u2693",
    name: {
      "zh-TW": "\u56DB\u8266\u7D71\u5E25",
      "zh-CN": "\u56DB\u8230\u7EDF\u5E05",
      en: "Armada Admiral"
    },
    desc: {
      "zh-TW": "\u7DE8\u7D44\u6EFF\u7DE8 3 \u8258\u8B77\u885B\u50DA\u8266\u96A8\u4E3B\u8266\u51FA\u5F81\uFF0C\u6210\u56DB\u8266\u6A6B\u6D77\u4E4B\u52E2\u3002",
      "zh-CN": "\u7F16\u7EC4\u6EE1\u7F16 3 \u8258\u62A4\u536B\u50DA\u8230\u968F\u4E3B\u8230\u51FA\u5F81\uFF0C\u6210\u56DB\u8230\u6A2A\u6D77\u4E4B\u52BF\u3002",
      en: "Commission a full squadron of 3 escort ships to sail alongside your flagship."
    },
    reqKind: "escorts_min",
    reqTarget: 3,
    rewardSilver: 240,
    rewardNotoriety: 40
  },
  {
    id: "title_warlord",
    icon: "\u2694\uFE0F",
    name: {
      "zh-TW": "\u7834\u6D6A\u6230\u795E",
      "zh-CN": "\u7834\u6D6A\u6218\u795E",
      en: "Broadside Warlord"
    },
    desc: {
      "zh-TW": "\u65BC\u842C\u6D0B\u7832\u706B\u4EA4\u92D2\u4E2D\u64CA\u6C89\u81F3\u5C11 5 \u8258\u6575\u8266\uFF0C\u5A01\u9707\u56DB\u6D77\u3002",
      "zh-CN": "\u4E8E\u4E07\u6D0B\u70AE\u706B\u4EA4\u950B\u4E2D\u51FB\u6C89\u81F3\u5C11 5 \u8258\u654C\u8230\uFF0C\u5A01\u9707\u56DB\u6D77\u3002",
      en: "Sink at least 5 hostile vessels in naval combat across the Myriad Seas."
    },
    reqKind: "sunk_min",
    reqTarget: 5,
    rewardSilver: 180,
    rewardNotoriety: 35
  },
  {
    id: "title_conqueror",
    icon: "\u{1F6A9}",
    name: {
      "zh-TW": "\u653B\u57CE\u62D4\u5BE8",
      "zh-CN": "\u653B\u57CE\u62D4\u5BE8",
      en: "Port Conqueror"
    },
    desc: {
      "zh-TW": "\u540D\u63DA\u842C\u6D0B\u8AF8\u6E2F\uFF0C\u7D2F\u7A4D\u5A01\u540D\u9054 150 \u9EDE\u4EE5\u4E0A\u3002",
      "zh-CN": "\u540D\u626C\u4E07\u6D0B\u8BF8\u6E2F\uFF0C\u7D2F\u79EF\u5A01\u540D\u8FBE 150 \u70B9\u4EE5\u4E0A\u3002",
      en: "Build your maritime renown to at least 150 across the ports of Fantatopia."
    },
    reqKind: "notoriety_min",
    reqTarget: 150,
    rewardSilver: 250,
    rewardNotoriety: 45
  },
  {
    id: "title_sect_elder",
    icon: "\u26E9\uFE0F",
    name: {
      "zh-TW": "\u5B97\u9580\u5BA2\u537F",
      "zh-CN": "\u5B97\u95E8\u5BA2\u537F",
      en: "Sect Elder"
    },
    desc: {
      "zh-TW": "\u8207\u4EFB\u4E00\u842C\u6D0B\u6B66\u5B78\u5B97\u9580\u7684\u9999\u706B\u597D\u611F\u9054 85 \u9EDE\u4EE5\u4E0A\uFF0C\u7372\u5949\u5BA2\u537F\u5C0A\u4F4D\u3002",
      "zh-CN": "\u4E0E\u4EFB\u4E00\u4E07\u6D0B\u6B66\u5B66\u5B97\u95E8\u7684\u9999\u706B\u597D\u611F\u8FBE 85 \u70B9\u4EE5\u4E0A\uFF0C\u83B7\u5949\u5BA2\u537F\u5C0A\u4F4D\u3002",
      en: "Reach 85+ affinity with any martial sect to be honored as an Elder."
    },
    reqKind: "sect_affinity_min",
    reqTarget: 85,
    rewardSilver: 220,
    rewardNotoriety: 40
  },
  {
    id: "title_demon_slayer",
    icon: "\u2744\uFE0F",
    name: {
      "zh-TW": "\u9756\u5317\u93AE\u5996\u738B",
      "zh-CN": "\u9756\u5317\u9547\u5996\u738B",
      en: "Boreal Demon Slayer"
    },
    desc: {
      "zh-TW": "\u633A\u9032\u5BD2\u5317\u6297\u5996\u6230\u7DDA\uFF0C\u624B\u63E1\u81F3\u5C11 3 \u679A\u5317\u6E9F\u5996\u6838\u3002",
      "zh-CN": "\u633A\u8FDB\u5BD2\u5317\u6297\u5996\u6218\u7EBF\uFF0C\u624B\u63E1\u81F3\u5C11 3 \u679A\u5317\u6E9F\u5996\u6838\u3002",
      en: "Brave the northern anti-demon front and hold at least 3 Northern Demon Cores."
    },
    reqKind: "demon_cores_min",
    reqTarget: 3,
    rewardSilver: 300,
    rewardNotoriety: 55
  },
  {
    id: "title_sovereign",
    icon: "\u{1F409}",
    name: {
      "zh-TW": "\u842C\u6D0B\u9738\u4E3B",
      "zh-CN": "\u4E07\u6D0B\u9738\u4E3B",
      en: "Sovereign of the Myriad Seas"
    },
    desc: {
      "zh-TW": "\u7DE0\u9020\u4E0D\u673D\u822A\u6D77\u50B3\u5947\uFF1A\u9818\u53D6\u81F3\u5C11 6 \u9805\u5176\u9918\u842C\u6D0B\u50B3\u5947\u7A31\u865F\uFF01",
      "zh-CN": "\u7F14\u9020\u4E0D\u673D\u822A\u6D77\u4F20\u5947\uFF1A\u9886\u53D6\u81F3\u5C11 6 \u9879\u5176\u4F59\u4E07\u6D0B\u4F20\u5947\u79F0\u53F7\uFF01",
      en: "Forge an immortal maritime legend by claiming at least 6 other Captain Titles!"
    },
    reqKind: "titles_min",
    reqTarget: 6,
    rewardSilver: 500,
    rewardNotoriety: 80,
    rewardDemonCores: 1
  }
];
var CAPTAIN_TITLE_BY_ID = Object.fromEntries(
  CAPTAIN_TITLES.map((t) => [t.id, t])
);

// src/shared/sim.ts
var WORLD_CLAMP_X = WORLD_HALF_X - 60;
var WORLD_CLAMP_Z = WORLD_HALF_Z - 60;
var SAIL_THROTTLE = [0, 0.55, 1];
var SPEED_PER_SAIL_LVL = 7.5;
var WIND_MULT_MIN = 0.48;
var WIND_MULT_PEAK = 1.35;
var TURN_RATE_FURLED = 0.72;
var TURN_RATE_BATTLE = 1.45;
var TURN_RATE_FULL = 0.95;
var HP_PER_HULL_LVL = 35;
var BASE_CANNON_DMG = 16;
var DMG_PER_CANNON_LVL = 4;
var RELOAD_BASE = 3.2;
var RELOAD_STEP = 0.22;
var RELOAD_MIN = 2.1;
var BALL_SPEED = 155;
var BALL_GRAVITY = 42;
var CHAIN_SHOT_DAMAGE_MULT = 0.78;
var CHAIN_SHOT_CRIPPLE_SEC = 4.5;
var CHAIN_SHOT_SLOW_MULT = 0.6;
var FIRE_SHOT_DAMAGE_MULT = 0.88;
var FIRE_SHOT_BURN_SEC = 5;
var FIRE_SHOT_DPS = 8;
var LONG_SHOT_RANGE = 520;
var LONG_SHOT_COOLDOWN = 6.5;
var BOARDING_RANGE = 115;
var BOARDING_COOLDOWN = 8;
var PORT_OCCUPY_DURATION_SEC = 300;
var PORT_CAPTURE_SILVER_REWARD = 250;
var PORT_CAPTURE_NOTORIETY_REWARD = 50;
var PORT_BATTERY_RANGE = 420;
var BRACE_COOLDOWN = 10;
var BRACE_DURATION = 2.5;
var BRACE_HEAL_RATIO = 0.15;
var TAVERN_FEAST_COST = 35;
var TAVERN_FEAST_DURATION_SEC = 180;
var TAVERN_FEAST_HEAL_HP = 25;
var SUPPLY_GATHER_COOLDOWN = 40;
var INSURANCE_COST = 50;
var INSURANCE_DURATION_MS = 10 * 60 * 1e3;
var INSURANCE_MAX_DURATION_MS = 30 * 60 * 1e3;
var HUMAN_RESPAWN_TIME = 4;
var AI_RESPAWN_TIME = 7;
var MAX_FLOTSAM_CHESTS = 48;
var MIN_RELIC_CHESTS = 5;
var CHEST_PICKUP_RADIUS = 19;
var HARBOR_REPAIR_RATE = 15;
var UPGRADE_MAX_LEVEL = 5;
var UPGRADE_BASE_COST = 100;
var MAX_OFFICER_STARS = 3;
var OFFICER_GIFT_COST = 60;
var OFFICER_GIFT_BOND_GAIN = 20;
var OFFICER_SPAR_BOND_GAIN = 12;
var OFFICER_SLOTS = ["navigator", "gunner", "quartermaster"];
var OFFICER_SLOT_LABELS = {
  navigator: { "zh-TW": "\u9818\u822A\u5E2D", "zh-CN": "\u9886\u822A\u5E2D", en: "Navigator Post" },
  gunner: { "zh-TW": "\u7832\u8853\u5E2D", "zh-CN": "\u70AE\u672F\u5E2D", en: "Gunner Post" },
  quartermaster: { "zh-TW": "\u5546\u52D9\u5E2D", "zh-CN": "\u5546\u52A1\u5E2D", en: "Quartermaster Post" }
};
var SHIP_RADIUS = 10;
var SHIP_HIT_RADIUS = 12;
var CHEST_SPAWN_HALF_X = WORLD_HALF_X - 360;
var CHEST_SPAWN_HALF_Z = WORLD_HALF_Z - 360;
var DEMON_MIN_PATROL_Z = gridToWorldZ(14);
var DEMON_MAX_WAYPOINT_Z = gridToWorldZ(13);
var DEMON_BOSS_HOME_X = gridToWorldX(28);
var DEMON_BOSS_HOME_Z = gridToWorldZ(6);
var DEMON_BOSS_ID = "boss-demon-dreadnought";
var SEA_SERPENT_HOME_X = gridToWorldX(14);
var SEA_SERPENT_HOME_Z = gridToWorldZ(27);
var SEA_SERPENT_ID = "boss-sea-serpent";
var MAX_ACTIVE_WANTED_LORDS = 2;
var WANTED_RESPAWN_DELAY_SEC = 90;
var WEATHER_WEIGHTS = [
  { kind: "clear", weight: 3 },
  { kind: "monsoon", weight: 3 },
  { kind: "storm", weight: 2 },
  { kind: "frost_mist", weight: 2 }
];
var WEATHER_ANNOUNCEMENTS = {
  clear: {
    "zh-TW": "\u842C\u6D0B\u96F2\u6563\u5929\u6674\uFF0C\u6D77\u9762\u6E5B\u85CD\u5982\u93E1\u3002",
    "zh-CN": "\u4E07\u6D0B\u4E91\u6563\u5929\u6674\uFF0C\u6D77\u9762\u6E5B\u84DD\u5982\u955C\u3002",
    en: "Skies clear across the Myriad Sea \u2014 calm azure waters ahead."
  },
  monsoon: {
    "zh-TW": "\u5B63\u98A8\u9A5F\u8D77\uFF01\u6EFF\u5E06\u9806\u98A8\u822A\u901F\u5927\u589E\uFF01",
    "zh-CN": "\u5B63\u98CE\u9AA4\u8D77\uFF01\u6EE1\u5E06\u987A\u98CE\u822A\u901F\u5927\u589E\uFF01",
    en: "Monsoon winds surge! Full sails gain brisk tailwind speed!"
  },
  storm: {
    "zh-TW": "\u9ED1\u6F6E\u66B4\u96F7\u4F86\u8972\uFF01\u6D6A\u6FE4\u7FFB\u6E67\uFF0C\u8AF8\u8266\u5C0F\u5FC3\u638C\u8235\uFF01",
    "zh-CN": "\u9ED1\u6F6E\u66B4\u96F7\u6765\u88AD\uFF01\u6D6A\u6D9B\u7FFB\u6D8C\uFF0C\u8BF8\u8230\u5C0F\u5FC3\u638C\u8235\uFF01",
    en: "Blacktide storm rolls in! Heavy swells and lightning across the sea!"
  },
  frost_mist: {
    "zh-TW": "\u5317\u6E9F\u5BD2\u9727\u5357\u4E0B\uFF0C\u6D77\u9762\u7C60\u7F69\u51B0\u5D50\uFF0C\u822A\u901F\u7565\u6E1B\u3002",
    "zh-CN": "\u5317\u6E9F\u5BD2\u96FE\u5357\u4E0B\uFF0C\u6D77\u9762\u7B3C\u7F69\u51B0\u5C9A\uFF0C\u822A\u901F\u7565\u51CF\u3002",
    en: "Northern Frost Mist drifts south \u2014 icy haze slows vessel headway."
  }
};
var AI_FLEET_BY_ID = new Map(
  CANON_AI_FLEET.map((def) => [def.id, def])
);
function trilingual(zhTW, zhCN, en) {
  return { "zh-TW": zhTW, "zh-CN": zhCN, en };
}
function clampNumber(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
function normalizeAngle(rad) {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function pickNextWeather(current) {
  const candidates = WEATHER_WEIGHTS.filter((w) => w.kind !== current);
  const totalWeight = candidates.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * totalWeight;
  for (const c of candidates) {
    r -= c.weight;
    if (r <= 0) return c.kind;
  }
  return candidates[0].kind;
}
function rollTreasureMap(excludeId) {
  const pool = excludeId ? TREASURE_MAP_POOL.filter((t) => t.id !== excludeId) : TREASURE_MAP_POOL;
  const candidates = pool.length > 0 ? pool : TREASURE_MAP_POOL;
  const rarityWeight = (r2) => r2 === "rare" ? 5 : r2 === "epic" ? 3 : 2;
  const totalWeight = candidates.reduce((acc, t) => acc + rarityWeight(t.rarity), 0);
  let r = Math.random() * totalWeight;
  let picked = candidates[0];
  for (const t of candidates) {
    r -= rarityWeight(t.rarity);
    if (r <= 0) {
      picked = t;
      break;
    }
  }
  return {
    id: picked.id,
    rarity: picked.rarity,
    name: picked.name,
    clue: picked.clue,
    x: picked.x,
    z: picked.z,
    rewardSilver: picked.rewardSilver,
    rewardNotoriety: picked.rewardNotoriety,
    rewardDemonCores: picked.rewardDemonCores ?? 0
  };
}
function computeWindMultiplier(heading, windAngle) {
  const diff = Math.abs(normalizeAngle(heading - windAngle));
  const deg = diff * 180 / Math.PI;
  if (deg <= 95) {
    const t2 = deg / 95;
    return 1.18 + (WIND_MULT_PEAK - 1.18) * Math.sin(t2 * (Math.PI / 2));
  }
  const t = (deg - 95) / 85;
  const smooth = t * t * (3 - 2 * t);
  return WIND_MULT_PEAK - (WIND_MULT_PEAK - WIND_MULT_MIN) * smooth;
}
function forwardVector(heading) {
  return { x: Math.sin(heading), z: Math.cos(heading) };
}
function starboardVector(heading) {
  return { x: -Math.cos(heading), z: Math.sin(heading) };
}
function portVector(heading) {
  return { x: Math.cos(heading), z: -Math.sin(heading) };
}
function createEmptyInput() {
  return {
    rudder: 0,
    sailStepDelta: 0,
    firePort: false,
    fireStarboard: false,
    fireAuto: false,
    brace: false,
    useSkill: false,
    fireLongShot: false,
    boardNearest: false
  };
}
function cargoUsedCount(cargoItems) {
  let total = 0;
  for (const qty of Object.values(cargoItems)) {
    if (Number.isFinite(qty) && qty > 0) {
      total += qty;
    }
  }
  return total;
}
function getOfficerStarMultiplier(stars) {
  if (stars >= MAX_OFFICER_STARS) return 1.55;
  if (stars === 2) return 1.25;
  return 1;
}
function getOfficerBondTier(bond) {
  const b = Number.isFinite(bond) ? Math.max(0, bond) : 0;
  if (b >= 100) {
    return {
      tier: 4,
      perkMult: 1.2,
      martialMult: 1.16,
      label: trilingual("\u540C\u821F\u5171\u6FDF", "\u540C\u821F\u5171\u6D4E", "Sworn Kin")
    };
  }
  if (b >= 75) {
    return {
      tier: 3,
      perkMult: 1.15,
      martialMult: 1.12,
      label: trilingual("\u751F\u6B7B\u4E4B\u4EA4", "\u751F\u6B7B\u4E4B\u4EA4", "Blood-Sworn")
    };
  }
  if (b >= 45) {
    return {
      tier: 2,
      perkMult: 1.1,
      martialMult: 1.08,
      label: trilingual("\u77E5\u5DF1", "\u77E5\u5DF1", "Confidant")
    };
  }
  if (b >= 20) {
    return {
      tier: 1,
      perkMult: 1.05,
      martialMult: 1.04,
      label: trilingual("\u888D\u6FA4", "\u888D\u6CFD", "Comrade")
    };
  }
  return {
    tier: 0,
    perkMult: 1,
    martialMult: 1,
    label: trilingual("\u521D\u8B58", "\u521D\u8BC6", "Acquaintance")
  };
}
function getOfficerPromoteCost(officer, currentStars) {
  if (currentStars >= MAX_OFFICER_STARS) return null;
  if (currentStars <= 1) {
    return { silver: Math.round(officer.cost * 0.75), cores: 0 };
  }
  return {
    silver: Math.round(officer.cost * 1.4),
    cores: officer.rarity === "super" || officer.rarity === "legendary" ? 1 : 0
  };
}
function syncActiveOfficerId(deck) {
  return deck.navigator ?? deck.gunner ?? deck.quartermaster ?? null;
}
function getCombinedOfficerBonuses(ship) {
  const totals = {
    speedBonus: 0,
    cannonDmgBonus: 0,
    bossDmgBonus: 0,
    reloadBonus: 0,
    skillCdBonus: 0,
    braceHealBonus: 0,
    dmgReduction: 0,
    tradeSellBonus: 0,
    holdBonus: 0,
    plunderBonus: 0
  };
  const seen = /* @__PURE__ */ new Set();
  const ids = [];
  if (ship.officerDeck) {
    for (const slot of OFFICER_SLOTS) {
      const id = ship.officerDeck[slot];
      if (id && !seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
  }
  if (ids.length === 0 && ship.activeOfficerId && !seen.has(ship.activeOfficerId)) {
    seen.add(ship.activeOfficerId);
    ids.push(ship.activeOfficerId);
  }
  let rawHoldBonus = 0;
  for (const id of ids) {
    const def = OFFICER_DEFS[id];
    if (!def) continue;
    const stars = clampNumber(Math.floor(ship.officerStars?.[id] ?? 1), 1, MAX_OFFICER_STARS);
    const bondTier = getOfficerBondTier(ship.officerBonds?.[id] ?? 0);
    const mult = getOfficerStarMultiplier(stars) * bondTier.perkMult;
    if (def.speedBonus) totals.speedBonus += def.speedBonus * mult;
    if (def.cannonDmgBonus) totals.cannonDmgBonus += def.cannonDmgBonus * mult;
    if (def.bossDmgBonus) totals.bossDmgBonus += def.bossDmgBonus * mult;
    if (def.reloadBonus) totals.reloadBonus += def.reloadBonus * mult;
    if (def.skillCdBonus) totals.skillCdBonus += def.skillCdBonus * mult;
    if (def.braceHealBonus) totals.braceHealBonus += def.braceHealBonus * mult;
    if (def.dmgReduction) totals.dmgReduction += def.dmgReduction * mult;
    if (def.tradeSellBonus) totals.tradeSellBonus += def.tradeSellBonus * mult;
    if (def.holdBonus) rawHoldBonus += def.holdBonus * mult;
    if (def.plunderBonus) totals.plunderBonus += def.plunderBonus * mult;
  }
  totals.holdBonus = Math.round(rawHoldBonus);
  return totals;
}
var SEA_WONDER_ID_SET = new Set(SEA_WONDERS.map((w) => w.id));
function checkOfficerUnlock(ship, officer) {
  const req = officer.unlockReq;
  if (!req) {
    return { unlocked: true, current: 1, target: 1 };
  }
  switch (req.kind) {
    case "quest_done": {
      const done = (ship.completedQuests ?? []).includes(req.questId);
      return { unlocked: done, current: done ? 1 : 0, target: 1 };
    }
    case "story_done": {
      const chain = STORY_CHAIN_BY_ID[req.storyId];
      const stage = ship.storyProgress?.[req.storyId] ?? 0;
      const target = chain?.chapters.length ?? 3;
      return { unlocked: stage >= target, current: stage, target };
    }
    case "sunk_min": {
      const current = Math.max(0, Math.floor(ship.shipsSunk ?? 0));
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case "wonders_min": {
      const current = (ship.discoveries ?? []).filter((id) => SEA_WONDER_ID_SET.has(id)).length;
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case "treasures_min": {
      const current = Math.max(0, Math.floor(ship.treasuresFound ?? 0));
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case "kingdom_rep": {
      const current = Math.floor(ship.kingdomRep?.[req.kingdom] ?? 0);
      return { unlocked: current >= req.minRep, current, target: req.minRep };
    }
    case "port_invest": {
      const current = Math.max(0, Math.floor(ship.portInvestments?.[req.portId] ?? 0));
      return { unlocked: current >= req.minLevel, current, target: req.minLevel };
    }
    case "total_invest": {
      const current = getTotalInvestLevels(ship.portInvestments);
      return { unlocked: current >= req.minLevels, current, target: req.minLevels };
    }
    case "demon_cores_min": {
      const current = Math.max(0, Math.floor(ship.demonCores ?? 0));
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case "notoriety_min": {
      const current = Math.floor(ship.notoriety ?? 0);
      return { unlocked: current >= req.count, current, target: req.count };
    }
  }
}
function checkTitleUnlocked(ship, def) {
  const target = def.reqTarget;
  switch (def.reqKind) {
    case "ports_visited": {
      const current = Math.max(1, (ship.visitedEvents ?? []).length);
      return { unlocked: current >= target, current, target };
    }
    case "treasury_or_convoy": {
      const treasury = Math.max(0, Math.floor(ship.treasuryGold ?? 0));
      const convoys = Math.max(0, Math.floor(ship.convoysCompleted ?? 0));
      const unlocked = treasury >= target || convoys >= 1;
      return { unlocked, current: unlocked ? Math.max(treasury, target) : treasury, target };
    }
    case "total_invest": {
      const current = getTotalInvestLevels(ship.portInvestments);
      return { unlocked: current >= target, current, target };
    }
    case "wonders_min": {
      const current = (ship.discoveries ?? []).filter((id) => SEA_WONDER_ID_SET.has(id)).length;
      return { unlocked: current >= target, current, target };
    }
    case "treasures_min": {
      const current = Math.max(0, Math.floor(ship.treasuresFound ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case "officers_min": {
      const current = (ship.recruitedOfficers ?? []).length;
      return { unlocked: current >= target, current, target };
    }
    case "escorts_min": {
      const current = (ship.escorts ?? []).length;
      return { unlocked: current >= target, current, target };
    }
    case "sunk_min": {
      const current = Math.max(0, Math.floor(ship.shipsSunk ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case "notoriety_min": {
      const current = Math.max(0, Math.floor(ship.notoriety ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case "sect_affinity_min": {
      const vals = Object.values(ship.sectAffinity ?? {}).filter(
        (v) => typeof v === "number" && Number.isFinite(v)
      );
      const current = vals.length > 0 ? Math.max(0, Math.floor(Math.max(...vals))) : 0;
      return { unlocked: current >= target, current, target };
    }
    case "demon_cores_min": {
      const current = Math.max(0, Math.floor(ship.demonCores ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case "titles_min": {
      const current = (ship.claimedTitles ?? []).filter((id) => id !== def.id).length;
      return { unlocked: current >= target, current, target };
    }
  }
}
function getActiveFigurehead(ship) {
  if (!ship.activeFigureheadId) return null;
  return FIGUREHEAD_DEFS[ship.activeFigureheadId] ?? null;
}
function getCombinedCabinBonuses(cabins, cabinOfficers, officerStars) {
  const totals = {
    cargoBonus: 0,
    cannonDmgBonus: 0,
    reloadBonus: 0,
    crewCapBonus: 0,
    plunderBonus: 0,
    maxHpBonus: 0,
    dmgReduction: 0,
    regenPerSec: 0,
    braceHealBonus: 0,
    speedBonus: 0,
    skillCdBonus: 0
  };
  if (!cabins || cabins.length === 0) return totals;
  let rawCargo = 0;
  let rawCrewCap = 0;
  let rawMaxHp = 0;
  for (let i = 0; i < cabins.length; i++) {
    const id = cabins[i];
    const def = CABIN_DEFS[id];
    if (!def) continue;
    const assignedOfficerId = cabinOfficers?.[i] ?? null;
    let mult = 1;
    if (assignedOfficerId && OFFICER_DEFS[assignedOfficerId]) {
      const stars = clampNumber(
        Math.floor(officerStars?.[assignedOfficerId] ?? 1),
        1,
        MAX_OFFICER_STARS
      );
      mult = 1.5 + (stars - 1) * 0.15;
    }
    if (def.cargoBonus) rawCargo += def.cargoBonus * mult;
    if (def.cannonDmgBonus) totals.cannonDmgBonus += def.cannonDmgBonus * mult;
    if (def.reloadBonus) totals.reloadBonus += def.reloadBonus * mult;
    if (def.crewCapBonus) rawCrewCap += def.crewCapBonus * mult;
    if (def.plunderBonus) totals.plunderBonus += def.plunderBonus * mult;
    if (def.maxHpBonus) rawMaxHp += def.maxHpBonus * mult;
    if (def.dmgReduction) totals.dmgReduction += def.dmgReduction * mult;
    if (def.regenPerSec) totals.regenPerSec += def.regenPerSec * mult;
    if (def.braceHealBonus) totals.braceHealBonus += def.braceHealBonus * mult;
    if (def.speedBonus) totals.speedBonus += def.speedBonus * mult;
    if (def.skillCdBonus) totals.skillCdBonus += def.skillCdBonus * mult;
  }
  totals.cargoBonus = Math.round(rawCargo);
  totals.crewCapBonus = Math.round(rawCrewCap);
  totals.maxHpBonus = Math.round(rawMaxHp);
  return totals;
}
function getShipCrewCap(ship) {
  return SHIP_CLASSES[ship.shipClass].crewCap + getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars).crewCapBonus;
}
function getShipMaxSupplies(ship) {
  const cabinBonus = (ship.shipCabins ?? []).reduce(
    (acc, id) => acc + (id === "crew_quarters" || id === "cargo_hold" ? 10 : 0),
    0
  );
  const cargoScale = (SHIP_CLASSES[ship.shipClass]?.cargoCap ?? 40) * 0.25;
  return Math.round(100 + cabinBonus + cargoScale);
}
function getCombinedEscortBonuses(escorts) {
  const totals = {
    cargoBonus: 0,
    speedBonus: 0,
    maxHpBonus: 0,
    dmgReduction: 0
  };
  if (!escorts || escorts.length === 0) return totals;
  for (const e of escorts) {
    const def = ESCORT_DEFS[e];
    if (!def) continue;
    totals.cargoBonus += def.cargoBonus;
    if (def.speedBonus) totals.speedBonus += def.speedBonus;
    if (def.maxHpBonus) totals.maxHpBonus += def.maxHpBonus;
    if (def.dmgReduction) totals.dmgReduction += def.dmgReduction;
  }
  return totals;
}
function cargoCapForShip(shipClass, escorts = [], activeOfficerId = null, officerDeck, officerStars, shipCabins, cabinOfficers, officerBonds) {
  const base = SHIP_CLASSES[shipClass].cargoCap;
  let bonus = getCombinedEscortBonuses(escorts).cargoBonus;
  const officerBonuses = getCombinedOfficerBonuses({
    officerDeck,
    activeOfficerId,
    officerStars,
    officerBonds
  });
  bonus += officerBonuses.holdBonus;
  bonus += getCombinedCabinBonuses(shipCabins, cabinOfficers, officerStars).cargoBonus;
  return base + bonus;
}
function getShipCargoCapacity(ship) {
  return cargoCapForShip(
    ship.shipClass,
    ship.escorts,
    ship.activeOfficerId,
    ship.officerDeck,
    ship.officerStars,
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerBonds
  );
}
function getMarqueBonuses(ship) {
  const k = ship.marqueKingdom;
  if (!k) return null;
  return LETTERS_OF_MARQUE[k] ?? null;
}
function isMarqueKingdom(kingdom) {
  return Object.prototype.hasOwnProperty.call(LETTERS_OF_MARQUE, kingdom);
}
function maxHpForShip(shipClass, hullUpgrade, activeFigureheadId = null, shipCabins, cabinOfficers, officerStars, escorts, marqueKingdom = null) {
  const fhBonus = activeFigureheadId ? FIGUREHEAD_DEFS[activeFigureheadId]?.maxHpBonus ?? 0 : 0;
  const cabinBonus = getCombinedCabinBonuses(shipCabins, cabinOfficers, officerStars).maxHpBonus;
  const escortBonus = getCombinedEscortBonuses(escorts).maxHpBonus;
  const base = SHIP_CLASSES[shipClass].maxHp + (Math.max(1, hullUpgrade) - 1) * HP_PER_HULL_LVL + fhBonus + cabinBonus + escortBonus;
  const marqueBonus = marqueKingdom ? LETTERS_OF_MARQUE[marqueKingdom]?.maxHpBonus ?? 0 : 0;
  return marqueBonus > 0 ? Math.round(base * (1 + marqueBonus)) : base;
}
function cannonDamageForShip(ship) {
  const base = BASE_CANNON_DMG + (Math.max(1, ship.cannonUpgrade) - 1) * DMG_PER_CANNON_LVL;
  const veteranCount = ship.crew.filter((c) => c === "veteran").length;
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const figurehead = ship.activeFigureheadId ? FIGUREHEAD_DEFS[ship.activeFigureheadId] : void 0;
  const cabinBonuses = getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars);
  const marqueBonus = getMarqueBonuses(ship)?.cannonDmgBonus ?? 0;
  const cannonBonus = officerBonuses.cannonDmgBonus + (figurehead?.cannonDmgBonus ?? 0) + cabinBonuses.cannonDmgBonus + marqueBonus;
  return Math.round(base * (1 + veteranCount * 0.18 + cannonBonus));
}
function reloadTimeForLevel(cannonUpgrade) {
  return Math.max(RELOAD_MIN, RELOAD_BASE - (Math.max(1, cannonUpgrade) - 1) * RELOAD_STEP);
}
function upgradeCost(currentLevel) {
  if (currentLevel >= UPGRADE_MAX_LEVEL) return 0;
  return UPGRADE_BASE_COST * Math.max(1, currentLevel);
}
function repairHullCost(ship, freeRepair = false) {
  if (ship.hp >= ship.maxHp || freeRepair) return 0;
  return Math.max(10, Math.ceil((ship.maxHp - ship.hp) * 0.45));
}
function computeTradeRouteExpectedSilver(route, ship, officerId) {
  let mult = 1;
  const off = officerId ? OFFICER_DEFS[officerId] : void 0;
  if (officerId && off) {
    const stars = clampNumber(
      Math.floor(ship.officerStars?.[officerId] ?? 1),
      1,
      MAX_OFFICER_STARS
    );
    mult += 0.15 + (off.tradeSellBonus ?? 0) + (stars - 1) * 0.1;
  }
  const fromLv = clampNumber(
    Math.floor(ship.portInvestments?.[route.fromPortId] ?? 0),
    0,
    MAX_PORT_INVEST_LEVEL
  );
  const toLv = clampNumber(
    Math.floor(ship.portInvestments?.[route.toPortId] ?? 0),
    0,
    MAX_PORT_INVEST_LEVEL
  );
  mult += (fromLv + toLv) * 0.03;
  mult += getMarqueBonuses(ship)?.convoyPayoutBonus ?? 0;
  return Math.round(route.baseRewardSilver * mult);
}
function veteranMultiplier(ship) {
  return 1 + ship.crew.filter((c) => c === "veteran").length * 0.18;
}
function plunderMultiplier(ship) {
  const officerPlunder = getCombinedOfficerBonuses(ship).plunderBonus;
  const figureheadPlunder = (ship.activeFigureheadId ? FIGUREHEAD_DEFS[ship.activeFigureheadId]?.plunderBonus : 0) ?? 0;
  const cabinPlunder = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars
  ).plunderBonus;
  const marquePlunder = getMarqueBonuses(ship)?.plunderBonus ?? 0;
  return 1 + ship.crew.filter((c) => c === "pcrew").length * 0.25 + officerPlunder + figureheadPlunder + cabinPlunder + marquePlunder;
}
function sailorSpeedMultiplier(ship) {
  return 1 + ship.crew.filter((c) => c === "sailor").length * 0.08;
}
function getFormationModifiers(formation) {
  switch (formation) {
    case "wedge":
      return { speedMult: 0.92, dmgMult: 1.15, incomingDmgReduction: 0 };
    case "crane":
      return { speedMult: 0.94, dmgMult: 1, incomingDmgReduction: 0.15 };
    case "line":
    default:
      return { speedMult: 1.12, dmgMult: 1, incomingDmgReduction: 0 };
  }
}
function damageReductionForShip(ship) {
  const classRed = SHIP_CLASSES[ship.shipClass].dmgReduction;
  const formRed = getFormationModifiers(ship.formation).incomingDmgReduction;
  const guardRed = ship.crew.filter((c) => c === "guard").length * 0.12;
  const officerRed = getCombinedOfficerBonuses(ship).dmgReduction;
  const figureheadRed = (ship.activeFigureheadId ? FIGUREHEAD_DEFS[ship.activeFigureheadId]?.dmgReduction : 0) ?? 0;
  const cabinRed = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars
  ).dmgReduction;
  const escortRed = getCombinedEscortBonuses(ship.escorts).dmgReduction;
  const braceRed = ship.braceTimer > 0 ? 0.35 : 0;
  return Math.min(
    0.68,
    classRed + formRed + guardRed + officerRed + figureheadRed + cabinRed + escortRed + braceRed
  );
}
function isClearOfPorts(x, z, pad, ports) {
  for (const port2 of ports) {
    const dx = x - port2.x;
    const dz = z - port2.z;
    const minDist = port2.radius + pad;
    if (dx * dx + dz * dz < minDist * minDist) return false;
  }
  return true;
}
function nudgeClearOfPorts(x, z, pad, ports) {
  let rx = x;
  let rz = z;
  for (const port2 of ports) {
    const dx = rx - port2.x;
    const dz = rz - port2.z;
    const dist = Math.hypot(dx, dz);
    const minDist = port2.radius + pad;
    if (dist < minDist) {
      const nx = dist > 1e-3 ? dx / dist : 1;
      const nz = dist > 1e-3 ? dz / dist : 0;
      rx = port2.x + nx * minDist;
      rz = port2.z + nz * minDist;
    }
  }
  return {
    x: clampNumber(rx, -WORLD_CLAMP_X, WORLD_CLAMP_X),
    z: clampNumber(rz, -WORLD_CLAMP_Z, WORLD_CLAMP_Z)
  };
}
function isInsideSafeHarbor(x, z, ports) {
  for (const port2 of ports) {
    if (!port2.isSafeHarbor) continue;
    const dx = x - port2.x;
    const dz = z - port2.z;
    if (dx * dx + dz * dz <= port2.harborRadius * port2.harborRadius) {
      return true;
    }
  }
  return false;
}
function distSqPointToSegment2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 1e-6) {
    const dx2 = px - ax;
    const dz2 = pz - az;
    return dx2 * dx2 + dz2 * dz2;
  }
  const t = clampNumber(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}
function findNearestDockablePort(x, z, ports = PORTS) {
  let nearest = null;
  let bestDistSq = Infinity;
  for (const port2 of ports) {
    if (port2.isDiscoveryOnly) continue;
    const dx = x - port2.x;
    const dz = z - port2.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= port2.harborRadius * port2.harborRadius && dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = port2;
    }
  }
  return nearest;
}
function findNearestPort(x, z, ports = PORTS) {
  let nearest = null;
  let bestDistSq = Infinity;
  for (const port2 of ports) {
    const dx = x - port2.x;
    const dz = z - port2.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = port2;
    }
  }
  return nearest;
}
function findNearestWater(x, z) {
  const cx = clampNumber(x, -WORLD_CLAMP_X, WORLD_CLAMP_X);
  const cz = clampNumber(z, -WORLD_CLAMP_Z, WORLD_CLAMP_Z);
  if (!isLandWorld(cx, cz)) {
    return { x: cx, z: cz };
  }
  const step = MAP_CELL_SIZE * 0.5;
  for (let ring = 1; ring <= 24; ring++) {
    const r = ring * step;
    const samples = Math.max(8, ring * 8);
    for (let i = 0; i < samples; i++) {
      const angle = i / samples * Math.PI * 2;
      const tx = clampNumber(cx + Math.cos(angle) * r, -WORLD_CLAMP_X, WORLD_CLAMP_X);
      const tz = clampNumber(cz + Math.sin(angle) * r, -WORLD_CLAMP_Z, WORLD_CLAMP_Z);
      if (!isLandWorld(tx, tz)) {
        return { x: tx, z: tz };
      }
    }
  }
  return { x: gridToWorldX(27), z: gridToWorldZ(23) };
}
function findSpawnPointAtPort(portId = STARTER_PORT_ID, angleSeed) {
  const port2 = PORT_BY_ID[portId] ?? PORT_BY_ID[STARTER_PORT_ID] ?? PORTS[0];
  const baseAngle = angleSeed ?? Math.random() * Math.PI * 2;
  const r = port2.radius + 38;
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = normalizeAngle(baseAngle + attempt * Math.PI / 6);
    const sx = port2.x + Math.sin(angle) * r;
    const sz = port2.z + Math.cos(angle) * r;
    if (!isLandWorld(sx, sz) && !resolveLandCollision(sx, sz, COAST_COLLISION_RADIUS).collided) {
      return { x: sx, z: sz, heading: angle };
    }
  }
  const safe = findNearestWater(port2.x, port2.z);
  return { x: safe.x, z: safe.z, heading: baseAngle };
}
function defaultSectAffinity() {
  return {
    wealth_aura: 0,
    tiangong_volley: 0,
    shushan_thunder: 0,
    qimen_wind: 0,
    kagemoon_slash: 0,
    thunderbolt_blast: 0,
    blacktide_fury: 0
  };
}
function defaultKingdomAffinity() {
  return {
    republic: 0,
    shuntian: 0,
    moonrise: 0,
    changfeng: 0,
    coalition: 0,
    outlaw: 0
  };
}
function adjustPortAffinity(ship, portId, delta) {
  const next = clampNumber(Math.round((ship.portAffinity[portId] ?? 0) + delta), -100, 100);
  ship.portAffinity[portId] = next;
  return next;
}
function adjustKingdomAffinity(ship, kingdom, delta) {
  const next = clampNumber(Math.round((ship.kingdomAffinity[kingdom] ?? 0) + delta), -100, 100);
  ship.kingdomAffinity[kingdom] = next;
  return next;
}
function adjustSectAffinity(ship, skillId, delta) {
  const next = clampNumber(Math.round((ship.sectAffinity[skillId] ?? 0) + delta), 0, 100);
  ship.sectAffinity[skillId] = next;
  return next;
}
function createShip(opts) {
  const kind = opts.kind ?? "player";
  const shipClass = opts.shipClass && SHIP_CLASSES[opts.shipClass] ? opts.shipClass : "skiff";
  const kingdom = opts.kingdom ?? "republic";
  const spawn = opts.x !== void 0 && opts.z !== void 0 ? { x: opts.x, z: opts.z, heading: opts.heading ?? 0 } : findSpawnPointAtPort(STARTER_PORT_ID);
  const hullUpgrade = clampNumber(Math.floor(opts.hullUpgrade ?? 1), 1, UPGRADE_MAX_LEVEL);
  const cannonUpgrade = clampNumber(Math.floor(opts.cannonUpgrade ?? 1), 1, UPGRADE_MAX_LEVEL);
  const sailUpgrade = clampNumber(Math.floor(opts.sailUpgrade ?? 1), 1, UPGRADE_MAX_LEVEL);
  const classDef = SHIP_CLASSES[shipClass];
  const cargoItems = {};
  if (opts.cargoItems) {
    for (const [goodId, qty] of Object.entries(opts.cargoItems)) {
      if (Number.isFinite(qty) && qty > 0) {
        cargoItems[goodId] = Math.floor(qty);
      }
    }
  }
  const shipCabins = (opts.shipCabins ?? []).filter((id) => Boolean(id && CABIN_DEFS[id])).slice(0, classDef.cabinSlots);
  const recruitedOfficers = [
    ...new Set(
      (opts.recruitedOfficers ?? []).filter((id) => Boolean(id && OFFICER_DEFS[id]))
    )
  ];
  const officerStars = {};
  for (const id of recruitedOfficers) {
    const rawStar = opts.officerStars?.[id];
    officerStars[id] = typeof rawStar === "number" && Number.isFinite(rawStar) ? clampNumber(Math.floor(rawStar), 1, MAX_OFFICER_STARS) : 1;
  }
  const officerBonds = {};
  if (opts.officerBonds) {
    for (const [oid, rawBond] of Object.entries(opts.officerBonds)) {
      if (!OFFICER_DEFS[oid]) continue;
      const val = Math.floor(Number(rawBond));
      if (Number.isFinite(val)) {
        officerBonds[oid] = clampNumber(val, 0, 100);
      }
    }
  }
  const assignedCabinOfficers = /* @__PURE__ */ new Set();
  const cabinOfficers = shipCabins.map((_, idx) => {
    const candidate = opts.cabinOfficers?.[idx] ?? null;
    if (candidate && OFFICER_DEFS[candidate] && recruitedOfficers.includes(candidate) && !assignedCabinOfficers.has(candidate)) {
      assignedCabinOfficers.add(candidate);
      return candidate;
    }
    return null;
  });
  const crewCap = getShipCrewCap({ shipClass, shipCabins, cabinOfficers, officerStars });
  const crew = [...opts.crew ?? []].slice(0, crewCap);
  const officerDeck = {
    navigator: null,
    gunner: null,
    quartermaster: null
  };
  const assignedOfficers = /* @__PURE__ */ new Set();
  if (opts.officerDeck) {
    for (const slot of OFFICER_SLOTS) {
      const candidate = opts.officerDeck[slot];
      if (candidate && OFFICER_DEFS[candidate] && recruitedOfficers.includes(candidate) && !assignedOfficers.has(candidate)) {
        officerDeck[slot] = candidate;
        assignedOfficers.add(candidate);
      }
    }
  }
  if (assignedOfficers.size === 0 && opts.activeOfficerId && OFFICER_DEFS[opts.activeOfficerId] && recruitedOfficers.includes(opts.activeOfficerId)) {
    officerDeck.navigator = opts.activeOfficerId;
  }
  const activeOfficerId = syncActiveOfficerId(officerDeck);
  const ownedFigureheads = [
    ...new Set(
      (opts.ownedFigureheads ?? []).filter(
        (id) => Boolean(id && FIGUREHEAD_DEFS[id])
      )
    )
  ];
  const activeFigureheadId = opts.activeFigureheadId && FIGUREHEAD_DEFS[opts.activeFigureheadId] && ownedFigureheads.includes(opts.activeFigureheadId) ? opts.activeFigureheadId : null;
  const escorts = [...opts.escorts ?? []].filter((e) => Boolean(e && Object.prototype.hasOwnProperty.call(ESCORT_DEFS, e))).slice(0, MAX_ESCORTS);
  const escortCooldowns = escorts.map(() => 0);
  const marqueKingdom = opts.marqueKingdom && isMarqueKingdom(opts.marqueKingdom) ? opts.marqueKingdom : null;
  const maxHp = maxHpForShip(
    shipClass,
    hullUpgrade,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    officerStars,
    escorts,
    marqueKingdom
  );
  const learnedSkills = [...new Set(opts.learnedSkills ?? [])];
  const discoveries = [...new Set(opts.discoveries ?? [])];
  const completedQuests = [...new Set(opts.completedQuests ?? [])];
  const visitedEvents = [...new Set(opts.visitedEvents ?? [])];
  const defaultTreasury = kind === "player" ? STARTER_TREASURY : 0;
  const kingdomRep = createDefaultKingdomRep();
  if (opts.kingdomRep) {
    for (const k of Object.keys(kingdomRep)) {
      const raw = opts.kingdomRep[k];
      if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
        kingdomRep[k] = Math.floor(raw);
      }
    }
  }
  const storyProgress = {};
  if (opts.storyProgress) {
    for (const [chainId, rawStage] of Object.entries(opts.storyProgress)) {
      const chain = STORY_CHAIN_BY_ID[chainId];
      if (!chain) continue;
      const stage = Math.floor(Number(rawStage));
      if (Number.isFinite(stage) && stage > 0) {
        storyProgress[chainId] = clampNumber(stage, 0, chain.chapters.length);
      }
    }
  }
  const portInvestments = {};
  if (opts.portInvestments) {
    for (const [portId, rawLv] of Object.entries(opts.portInvestments)) {
      if (!PORT_BY_ID[portId]) continue;
      const lv = Math.floor(Number(rawLv));
      if (Number.isFinite(lv) && lv > 0) {
        portInvestments[portId] = clampNumber(lv, 0, MAX_PORT_INVEST_LEVEL);
      }
    }
  }
  const portAffinity = {};
  if (opts.portAffinity) {
    for (const [portId, rawVal] of Object.entries(opts.portAffinity)) {
      if (!PORT_BY_ID[portId]) continue;
      const val = Math.round(Number(rawVal));
      if (Number.isFinite(val)) {
        portAffinity[portId] = clampNumber(val, -100, 100);
      }
    }
  }
  const sectAffinity = defaultSectAffinity();
  if (opts.sectAffinity) {
    for (const skillId of Object.keys(sectAffinity)) {
      const rawVal = opts.sectAffinity[skillId];
      if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
        sectAffinity[skillId] = clampNumber(Math.round(rawVal), 0, 100);
      }
    }
  }
  const kingdomAffinity = defaultKingdomAffinity();
  if (opts.kingdomAffinity) {
    for (const k of Object.keys(kingdomAffinity)) {
      const rawVal = opts.kingdomAffinity[k];
      if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
        kingdomAffinity[k] = clampNumber(Math.round(rawVal), -100, 100);
      }
    }
  }
  const claimedTitles = [
    ...new Set(
      (opts.claimedTitles ?? []).filter((id) => Boolean(id && CAPTAIN_TITLE_BY_ID[id]))
    )
  ];
  const activeTitleId = opts.activeTitleId && CAPTAIN_TITLE_BY_ID[opts.activeTitleId] && claimedTitles.includes(opts.activeTitleId) ? opts.activeTitleId : null;
  const maxSupplies = getShipMaxSupplies({ shipClass, shipCabins });
  const supplies = clampNumber(
    typeof opts.supplies === "number" && Number.isFinite(opts.supplies) ? opts.supplies : maxSupplies,
    0,
    maxSupplies
  );
  const bankSilver = Math.max(0, Math.floor(opts.bankSilver ?? 0));
  const insuranceUntil = Math.max(0, Math.floor(opts.insuranceUntil ?? 0));
  return {
    id: opts.id,
    uid: opts.uid ?? null,
    name: opts.name.slice(0, 32) || "Captain",
    kind,
    shipClass,
    kingdom,
    color: opts.color,
    x: spawn.x,
    z: spawn.z,
    heading: opts.heading ?? spawn.heading,
    speed: 0,
    turnVel: 0,
    heel: 0,
    sailLevel: kind !== "player" ? 2 : 0,
    hp: maxHp,
    maxHp,
    cargoGold: 0,
    treasuryGold: Math.max(0, Math.floor(opts.treasuryGold ?? defaultTreasury)),
    cargoItems,
    cargoCap: cargoCapForShip(
      shipClass,
      escorts,
      activeOfficerId,
      officerDeck,
      officerStars,
      shipCabins,
      cabinOfficers,
      officerBonds
    ),
    crew,
    crewCap,
    recruitedOfficers,
    activeOfficerId,
    officerDeck,
    officerStars,
    officerBonds,
    ownedFigureheads,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    sectSkill: opts.sectSkill ?? null,
    learnedSkills,
    skillCooldown: 0,
    windBuffTimer: 0,
    crewFeastTimer: 0,
    notoriety: Math.max(0, Math.floor(opts.notoriety ?? 0)),
    shipsSunk: Math.max(0, Math.floor(opts.shipsSunk ?? 0)),
    hullUpgrade,
    cannonUpgrade,
    sailUpgrade,
    portCooldown: 0,
    starboardCooldown: 0,
    longShotCd: 0,
    boardingCd: 0,
    hostilePorts: {},
    braceCooldown: 0,
    braceTimer: 0,
    ammoType: "round",
    burnTimer: 0,
    sailCrippleTimer: 0,
    inSafeHarbor: isInsideSafeHarbor(spawn.x, spawn.z, PORTS),
    dockedPortId: findNearestDockablePort(spawn.x, spawn.z, PORTS)?.id ?? null,
    discoveries,
    activeQuestId: opts.activeQuestId ?? null,
    questProgress: Math.max(0, Math.floor(opts.questProgress ?? 0)),
    completedQuests,
    visitedEvents,
    demonCores: Math.max(0, Math.floor(opts.demonCores ?? 0)),
    alive: true,
    respawnTimer: 0,
    lastAttackerId: null,
    aiTimer: 0,
    aiTargetX: spawn.x,
    aiTargetZ: spawn.z,
    aiState: "patrol",
    windMult: 1,
    escorts,
    escortCooldowns,
    formation: opts.formation === "line" || opts.formation === "wedge" || opts.formation === "crane" ? opts.formation : "line",
    kingdomRep,
    portAffinity,
    sectAffinity,
    kingdomAffinity,
    storyProgress,
    portInvestments,
    dividendTimer: 60,
    activeTreasureMap: opts.activeTreasureMap ? { ...opts.activeTreasureMap } : null,
    treasuresFound: Math.max(0, Math.floor(opts.treasuresFound ?? 0)),
    activeTradeRoutes: [],
    convoysCompleted: 0,
    claimedTitles,
    activeTitleId,
    supplies,
    maxSupplies,
    supplyGatherCooldown: 0,
    bankSilver,
    insuranceUntil,
    marqueKingdom,
    input: createEmptyInput()
  };
}
function spawnFlotsamChest(world2, custom) {
  let x = custom?.x ?? 0;
  let z = custom?.z ?? 0;
  if (!custom) {
    let found = false;
    for (let tries = 0; tries < 80; tries++) {
      const tx = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_X;
      const tz = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_Z;
      if (!isLandWorld(tx, tz) && isClearOfPorts(tx, tz, 48, world2.ports)) {
        x = tx;
        z = tz;
        found = true;
        break;
      }
    }
    if (!found) {
      const fallback = nudgeClearOfPorts(gridToWorldX(30), gridToWorldZ(25), 48, world2.ports);
      const water = findNearestWater(fallback.x, fallback.z);
      x = water.x;
      z = water.z;
    }
  } else {
    const safe = findNearestWater(x, z);
    x = safe.x;
    z = safe.z;
  }
  const chest = {
    id: world2.nextChestId++,
    x,
    z,
    gold: custom?.gold ?? 30 + Math.floor(Math.random() * 46),
    isPlunder: custom?.isPlunder ?? false,
    ...custom?.isDemonCore !== void 0 ? { isDemonCore: custom.isDemonCore } : {},
    ...custom?.isRelic !== void 0 ? { isRelic: custom.isRelic } : {},
    ...custom?.goodId !== void 0 ? { goodId: custom.goodId } : {},
    bobPhase: Math.random() * Math.PI * 2
  };
  world2.chests.push(chest);
  return chest;
}
function spawnRelicChest(world2) {
  let x = gridToWorldX(32);
  let z = gridToWorldZ(28);
  let found = false;
  const jinding = PORT_BY_ID[STARTER_PORT_ID];
  const jx = jinding?.x ?? 0;
  const jz = jinding?.z ?? 0;
  for (let tries = 0; tries < 80; tries++) {
    const tx = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_X;
    const tz = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_Z;
    if (!isLandWorld(tx, tz) && Math.hypot(tx - jx, tz - jz) >= 1200 && isClearOfPorts(tx, tz, 60, world2.ports)) {
      x = tx;
      z = tz;
      found = true;
      break;
    }
  }
  if (!found) {
    const fallback = nudgeClearOfPorts(gridToWorldX(32), gridToWorldZ(28), 60, world2.ports);
    const water = findNearestWater(fallback.x, fallback.z);
    x = water.x;
    z = water.z;
  }
  return spawnFlotsamChest(world2, {
    x,
    z,
    gold: 140 + Math.floor(Math.random() * 61),
    isPlunder: false,
    isRelic: true
  });
}
function spawnDemonBoss(world2) {
  const nudged = nudgeClearOfPorts(DEMON_BOSS_HOME_X, DEMON_BOSS_HOME_Z, 48, world2.ports);
  const pos = findNearestWater(nudged.x, nudged.z);
  const boss = createShip({
    id: DEMON_BOSS_ID,
    name: "\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8266",
    kind: "demon",
    shipClass: "treasure",
    kingdom: "outlaw",
    color: "#4de8ff",
    x: pos.x,
    z: pos.z,
    heading: Math.atan2(-pos.x, -pos.z),
    hullUpgrade: 3,
    cannonUpgrade: 3,
    sailUpgrade: 2
  });
  boss.maxHp = 950;
  boss.hp = 950;
  boss.isBoss = true;
  boss.bossPulseCooldown = 10;
  boss.sailLevel = 2;
  boss.cargoGold = 240;
  boss.aiTargetX = pos.x;
  boss.aiTargetZ = pos.z;
  world2.ships.set(boss.id, boss);
  return boss;
}
function spawnSeaSerpent(world2) {
  const nudged = nudgeClearOfPorts(SEA_SERPENT_HOME_X, SEA_SERPENT_HOME_Z, 48, world2.ports);
  const pos = findNearestWater(nudged.x, nudged.z);
  const serpent = createShip({
    id: SEA_SERPENT_ID,
    name: "\u6EC4\u6D77\u7384\u86DF\u30FB\u842C\u6D0B\u7384\u9C57",
    kind: "demon",
    shipClass: "treasure",
    kingdom: "outlaw",
    color: "#10b981",
    x: pos.x,
    z: pos.z,
    heading: Math.atan2(-pos.x, -pos.z),
    hullUpgrade: 2,
    cannonUpgrade: 2,
    sailUpgrade: 2
  });
  serpent.maxHp = 780;
  serpent.hp = 780;
  serpent.isBoss = true;
  serpent.isSeaSerpent = true;
  serpent.bossPulseCooldown = 12;
  serpent.sailLevel = 2;
  serpent.cargoGold = 220;
  serpent.aiTargetX = pos.x;
  serpent.aiTargetZ = pos.z;
  world2.ships.set(serpent.id, serpent);
  return serpent;
}
function spawnWantedPirateLord(world2, preferredDef) {
  const activeIds = /* @__PURE__ */ new Set();
  for (const s of world2.ships.values()) {
    if (s.alive && s.wantedBountyId) {
      activeIds.add(s.wantedBountyId);
    }
  }
  let def = preferredDef;
  if (!def) {
    const candidates = WANTED_BOUNTY_POOL.filter((b) => !activeIds.has(b.id));
    if (candidates.length === 0) return null;
    def = candidates[Math.floor(Math.random() * candidates.length)];
  }
  const nudged = nudgeClearOfPorts(def.patrolX, def.patrolZ, 55, world2.ports);
  const pos = findNearestWater(nudged.x, nudged.z);
  const lord = createShip({
    id: `wanted-${def.id}`,
    name: `${def.name["zh-TW"]}\u300C${def.title["zh-TW"]}\u300D`,
    kind: "pirate",
    shipClass: def.shipClass,
    kingdom: "outlaw",
    color: "#8f1d22",
    x: pos.x,
    z: pos.z,
    heading: Math.atan2(-pos.x, -pos.z),
    hullUpgrade: 2,
    cannonUpgrade: 2,
    sailUpgrade: 2
  });
  lord.wantedBountyId = def.id;
  lord.maxHp = def.maxHp;
  lord.hp = def.maxHp;
  lord.sailLevel = 2;
  lord.cargoGold = 140;
  lord.aiTargetX = pos.x;
  lord.aiTargetZ = pos.z;
  world2.ships.set(lord.id, lord);
  return lord;
}
function defaultAiCargoGold(kind) {
  if (kind === "merchant") return 85;
  if (kind === "demon") return 110;
  return 65;
}
function rotateMarketEvent(world2) {
  const candidates = MARKET_EVENT_POOL.length > 1 ? MARKET_EVENT_POOL.filter((e) => e.id !== world2.marketEvent?.id) : MARKET_EVENT_POOL;
  const tpl = candidates[Math.floor(Math.random() * candidates.length)] ?? MARKET_EVENT_POOL[0];
  const duration = 90 + Math.random() * 30;
  const ev = {
    ...tpl,
    goodIds: [...tpl.goodIds],
    remainingSec: Math.ceil(duration)
  };
  world2.marketEvent = ev;
  world2.marketEventTimer = duration;
  const port2 = PORT_BY_ID[ev.portId];
  world2.pendingEvents.push({
    type: "market_boom",
    x: port2?.x ?? 0,
    y: 2,
    z: port2?.z ?? 0,
    portId: ev.portId,
    text: ev.labelI18n.en,
    textI18n: ev.labelI18n
  });
  return ev;
}
var SEA_ENCOUNTER_TEMPLATES = [
  {
    id: "enc_republic_distress",
    kind: "distress",
    kingdom: "republic",
    x: gridToWorldX(24),
    z: gridToWorldZ(18),
    rewardGold: 160,
    rewardRep: 22,
    titleI18n: {
      "zh-TW": "\u5546\u696D\u5171\u548C\u5546\u8239\u9047\u96AA\uFF01\u91D1\u9F0E\u5546\u968A\u6B63\u767C\u51FA\u6C42\u6551\u4FE1\u865F\uFF01",
      "zh-CN": "\u5546\u4E1A\u5171\u548C\u5546\u8239\u9047\u9669\uFF01\u91D1\u9F0E\u5546\u961F\u6B63\u53D1\u51FA\u6C42\u6551\u4FE1\u53F7\uFF01",
      en: "Republic Merchant Distress! A Jinding convoy is firing distress flares!"
    }
  },
  {
    id: "enc_shuntian_tea_convoy",
    kind: "distress",
    kingdom: "shuntian",
    x: gridToWorldX(34),
    z: gridToWorldZ(24),
    rewardGold: 180,
    rewardRep: 24,
    titleI18n: {
      "zh-TW": "\u9806\u5929\u8336\u74F7\u6F15\u8239\u53D7\u56F0\uFF01\u6025\u9700\u53CB\u8266\u99B3\u63F4\u8B77\u822A\uFF01",
      "zh-CN": "\u987A\u5929\u8336\u74F7\u6F15\u8239\u53D7\u56F0\uFF01\u6025\u9700\u53CB\u8230\u9A70\u63F4\u62A4\u822A\uFF01",
      en: "Shuntian Tea Convoy Distress! Imperial barges request immediate escort!"
    }
  },
  {
    id: "enc_moonrise_blade_courier",
    kind: "distress",
    kingdom: "moonrise",
    x: gridToWorldX(16),
    z: gridToWorldZ(22),
    rewardGold: 195,
    rewardRep: 25,
    titleI18n: {
      "zh-TW": "\u6708\u51FA\u528D\u4F7F\u5FEB\u8239\u9047\u96AA\uFF01\u897F\u6D77\u6025\u4FE1\u8ACB\u6C42\u63F4\u624B\uFF01",
      "zh-CN": "\u6708\u51FA\u5251\u4F7F\u5FEB\u8239\u9047\u9669\uFF01\u897F\u6D77\u6025\u4FE1\u8BF7\u6C42\u63F4\u624B\uFF01",
      en: "Moonrise Blade Courier Distress! A Tsukikyo dispatch sloop needs aid!"
    }
  },
  {
    id: "enc_jingbei_north_bounty",
    kind: "bounty",
    kingdom: "coalition",
    x: gridToWorldX(26),
    z: gridToWorldZ(8),
    rewardGold: 240,
    rewardRep: 30,
    titleI18n: {
      "zh-TW": "\u9756\u5317\u5BD2\u6D77\u6025\u8CDE\uFF01\u5317\u6E9F\u5996\u9727\u4E2D\u73FE\u51FA\u806F\u8ECD\u91CD\u8CDE\u76EE\u6A19\uFF01",
      "zh-CN": "\u9756\u5317\u5BD2\u6D77\u6025\u8D4F\uFF01\u5317\u6E9F\u5996\u96FE\u4E2D\u73B0\u51FA\u8054\u519B\u91CD\u8D4F\u76EE\u6807\uFF01",
      en: "Jingbei Northern Bounty! Coalition command posts a high-priority sea bounty!"
    }
  }
];
function spawnSeaEncounter(world2) {
  let tpl;
  if (world2.tick === 0 && !world2.seaEncounter) {
    tpl = SEA_ENCOUNTER_TEMPLATES[0];
  } else {
    const candidates = SEA_ENCOUNTER_TEMPLATES.length > 1 ? SEA_ENCOUNTER_TEMPLATES.filter((t) => t.id !== world2.seaEncounter?.id) : SEA_ENCOUNTER_TEMPLATES;
    tpl = candidates[Math.floor(Math.random() * candidates.length)] ?? SEA_ENCOUNTER_TEMPLATES[0];
  }
  const waterPos = findNearestWater(tpl.x, tpl.z);
  const enc = {
    ...tpl,
    x: waterPos.x,
    z: waterPos.z,
    remainingSec: 85
  };
  world2.seaEncounter = enc;
  world2.seaEncounterTimer = 85;
  world2.pendingEvents.push({
    type: "sea_encounter",
    x: enc.x,
    y: 2,
    z: enc.z,
    amount: enc.rewardGold,
    text: enc.titleI18n.en,
    textI18n: enc.titleI18n
  });
  return enc;
}
function createWorld(seedWindAngle = Math.PI * 0.28) {
  const initialBoom = MARKET_EVENT_POOL[0];
  const portForts = /* @__PURE__ */ new Map();
  for (const port2 of PORTS) {
    const maxFortHp = port2.isCapital || port2.id === "jingbei" || port2.id === "jinding" ? 520 : 360;
    portForts.set(port2.id, {
      portId: port2.id,
      fortHp: maxFortHp,
      maxFortHp,
      occupiedByShipId: null,
      occupiedByName: null,
      occupyRemainingSec: 0,
      batteryCd: 0
    });
  }
  const world2 = {
    tick: 0,
    time: 0,
    windAngle: seedWindAngle,
    windSpeed: 14,
    weather: "clear",
    weatherTimer: 85,
    timeOfDay: 0.18,
    bossRespawnTimer: 0,
    bossDamageByShip: {},
    serpentRespawnTimer: 0,
    serpentDamageByShip: {},
    wantedRespawnTimers: [],
    marketEvent: initialBoom ? {
      ...initialBoom,
      goodIds: [...initialBoom.goodIds],
      remainingSec: 95
    } : null,
    marketEventTimer: 95,
    seaEncounter: null,
    seaEncounterTimer: 85,
    ports: PORTS.map((p) => ({ ...p })),
    portForts,
    whirlpools: WHIRLPOOLS.map((w) => ({ ...w })),
    ships: /* @__PURE__ */ new Map(),
    projectiles: [],
    chests: [],
    nextProjectileId: 1,
    nextChestId: 1,
    pendingEvents: []
  };
  for (const def of CANON_AI_FLEET) {
    const nudged = nudgeClearOfPorts(def.homeX, def.homeZ, 48, world2.ports);
    const pos = findNearestWater(nudged.x, nudged.z);
    const ship = createShip({
      id: def.id,
      name: def.name,
      kind: def.kind,
      shipClass: def.shipClass,
      kingdom: def.kingdom,
      color: def.color,
      x: pos.x,
      z: pos.z,
      heading: Math.atan2(-pos.x, -pos.z)
    });
    ship.sailLevel = 2;
    ship.cargoGold = defaultAiCargoGold(def.kind);
    ship.aiTargetX = pos.x;
    ship.aiTargetZ = def.kind === "demon" ? Math.min(pos.z, DEMON_MAX_WAYPOINT_Z) : pos.z;
    world2.ships.set(ship.id, ship);
  }
  spawnDemonBoss(world2);
  spawnSeaSerpent(world2);
  for (let i = 0; i < MAX_ACTIVE_WANTED_LORDS; i++) {
    spawnWantedPirateLord(world2);
  }
  spawnSeaEncounter(world2);
  for (let i = 0; i < MIN_RELIC_CHESTS; i++) {
    spawnRelicChest(world2);
  }
  for (let i = 0; i < Math.max(0, MAX_FLOTSAM_CHESTS - MIN_RELIC_CHESTS); i++) {
    spawnFlotsamChest(world2);
  }
  return world2;
}
function handleShipSunk(world2, attacker, victim, callbacks = {}) {
  if (!victim.alive) return;
  victim.alive = false;
  victim.hp = 0;
  victim.respawnTimer = victim.kind === "player" ? HUMAN_RESPAWN_TIME : AI_RESPAWN_TIME;
  victim.speed = 0;
  victim.turnVel = 0;
  victim.burnTimer = 0;
  victim.sailCrippleTimer = 0;
  const nowMs = Date.now();
  if (victim.kind === "player" && victim.insuranceUntil > nowMs) {
    let cargoValue = victim.cargoGold;
    for (const [goodId, qty] of Object.entries(victim.cargoItems)) {
      if (qty > 0) {
        cargoValue += qty * (TRADE_GOODS[goodId]?.basePrice ?? 20);
      }
    }
    const payout = Math.max(120, Math.round(cargoValue * 0.8));
    victim.bankSilver += payout;
    victim.insuranceUntil = 0;
    const insText = trilingual(
      `\u{1F6E1}\uFE0F \u56DB\u570B\u6D77\u5546\u9280\u865F\u7406\u8CE0\u5165\u5E33\uFF01\u6C89\u8239\u8CA8\u640D\u7406\u8CE0 +${payout} \u5169\u5DF2\u5B58\u5165\u9280\u865F\u91D1\u5EAB\uFF01`,
      `\u{1F6E1}\uFE0F \u56DB\u56FD\u6D77\u5546\u94F6\u53F7\u7406\u8D54\u5165\u8D26\uFF01\u6C89\u8239\u8D27\u635F\u7406\u8D54 +${payout} \u4E24\u5DF2\u5B58\u5165\u94F6\u53F7\u91D1\u5E93\uFF01`,
      `\u{1F6E1}\uFE0F Four-Kingdom Bank Insurance Payout! +${payout} taels deposited into your bank vault!`
    );
    world2.pendingEvents.push({
      type: "insurance_payout",
      x: victim.x,
      y: 4,
      z: victim.z,
      shipId: victim.id,
      amount: payout,
      text: insText.en,
      textI18n: insText
    });
    callbacks.onCaptainStateChanged?.(victim);
  }
  const dropped = Math.floor(victim.cargoGold * 0.5);
  const baseDrop = dropped + (victim.kind === "demon" ? 90 : 40);
  const dropGold = attacker ? Math.round(baseDrop * plunderMultiplier(attacker)) : baseDrop;
  victim.cargoGold = Math.max(0, victim.cargoGold - dropped);
  spawnFlotsamChest(world2, {
    x: victim.x,
    z: victim.z,
    gold: dropGold,
    isPlunder: true,
    ...victim.kind === "demon" ? { isDemonCore: true } : {}
  });
  if (attacker) {
    attacker.shipsSunk += 1;
    attacker.notoriety += victim.kind === "demon" ? 300 : 200;
    if (attacker.kind === "player") {
      attacker.supplies = Math.min(attacker.maxSupplies, attacker.supplies + 15);
    }
    if (victim.kind === "pirate") {
      const nearPort = findNearestPort(victim.x, victim.z, world2.ports);
      const repKingdom = nearPort?.kingdom ?? "republic";
      attacker.kingdomRep[repKingdom] = (attacker.kingdomRep[repKingdom] ?? 0) + 8;
      if (!victim.wantedBountyId && attacker.kind === "player" && !attacker.activeTreasureMap && Math.random() < 0.35) {
        const rolled = rollTreasureMap();
        attacker.activeTreasureMap = rolled;
        const mapDropText = trilingual(
          `\u{1F5FA}\uFE0F \u81EA\u6D77\u76DC\u8239\u9577\u8259\u4E2D\u641C\u7372\u50B3\u5947\u85CF\u5BF6\u5716\u3010${rolled.name["zh-TW"]}\u3011\uFF01`,
          `\u{1F5FA}\uFE0F \u81EA\u6D77\u76D7\u8239\u957F\u8231\u4E2D\u641C\u83B7\u4F20\u5947\u85CF\u5B9D\u56FE\u3010${rolled.name["zh-CN"]}\u3011\uFF01`,
          `\u{1F5FA}\uFE0F Looted Legendary Treasure Map: ${rolled.name.en}!`
        );
        world2.pendingEvents.push({
          type: "callout",
          x: victim.x,
          y: 4,
          z: victim.z,
          shipId: attacker.id,
          text: mapDropText.en,
          textI18n: mapDropText
        });
      }
    } else if (victim.kind === "demon") {
      attacker.kingdomRep.coalition = (attacker.kingdomRep.coalition ?? 0) + 15;
    }
    if (attacker.activeQuestId) {
      const quest = QUEST_BY_ID[attacker.activeQuestId];
      if (quest && quest.kind === "bounty" && quest.targetShipKind === victim.kind) {
        const targetCount = quest.targetCount ?? 1;
        attacker.questProgress = Math.min(targetCount, attacker.questProgress + 1);
      }
    }
    if (attacker.kind === "player" && attacker.marqueKingdom && (victim.kind === "pirate" || Boolean(victim.wantedBountyId) || victim.kind === "demon")) {
      const marqueKingdom = attacker.marqueKingdom;
      const marqueDef = LETTERS_OF_MARQUE[marqueKingdom];
      const wantedReward = victim.wantedBountyId && WANTED_BOUNTY_BY_ID[victim.wantedBountyId] ? WANTED_BOUNTY_BY_ID[victim.wantedBountyId].rewardSilver : 0;
      const baseBounty = wantedReward > 0 ? wantedReward : dropGold;
      const marqueBonusSilver = Math.max(1, Math.round(baseBounty * 0.25));
      attacker.treasuryGold += marqueBonusSilver;
      const curAff = attacker.kingdomAffinity[marqueKingdom] ?? 0;
      attacker.kingdomAffinity[marqueKingdom] = clampNumber(Math.round(curAff + 4), 0, 100);
      const marqueText = trilingual(
        `${marqueDef.icon} \u3010${marqueDef.name["zh-TW"]}\u3011\u79C1\u63A0\u6230\u529F\uFF01\u8FFD\u52A0\u8CDE\u9280 +${marqueBonusSilver} \u5169\uFF0C${KINGDOM_NAMES[marqueKingdom]["zh-TW"]}\u597D\u611F +4\uFF01`,
        `${marqueDef.icon} \u3010${marqueDef.name["zh-CN"]}\u3011\u79C1\u63A0\u6218\u529F\uFF01\u8FFD\u52A0\u8D4F\u94F6 +${marqueBonusSilver} \u4E24\uFF0C${KINGDOM_NAMES[marqueKingdom]["zh-CN"]}\u597D\u611F +4\uFF01`,
        `${marqueDef.icon} ${marqueDef.name.en} Privateer Bounty! +${marqueBonusSilver} bonus silver & +4 ${KINGDOM_NAMES[marqueKingdom].en} Affinity!`
      );
      world2.pendingEvents.push({
        type: "callout",
        x: victim.x,
        y: 4,
        z: victim.z,
        shipId: attacker.id,
        amount: marqueBonusSilver,
        text: marqueText.en,
        textI18n: marqueText
      });
      callbacks.onCaptainStateChanged?.(attacker);
    }
    callbacks.onShipSunk?.(attacker, victim, dropGold);
    if (attacker.uid) {
      callbacks.onCaptainStateChanged?.(attacker);
    }
  }
  const sinkText = attacker ? trilingual(
    `${attacker.name} \u64CA\u6C89\u4E86 ${victim.name}\uFF01\uFF08\u6389\u843D ${dropGold} \u5169\u6230\u5229\u54C1${victim.kind === "demon" ? "\u8207\u5BD2\u5317\u5996\u6838" : ""}\uFF09`,
    `${attacker.name} \u51FB\u6C89\u4E86 ${victim.name}\uFF01\uFF08\u6389\u843D ${dropGold} \u4E24\u6218\u5229\u54C1${victim.kind === "demon" ? "\u4E0E\u5BD2\u5317\u5996\u6838" : ""}\uFF09`,
    `${attacker.name} sank ${victim.name}! (${dropGold} taels plunder${victim.kind === "demon" ? " + Demon Core" : ""})`
  ) : trilingual(
    `${victim.name} \u846C\u8EAB\u842C\u6D0B\u6012\u6FE4\uFF01\uFF08\u6389\u843D ${dropGold} \u5169\uFF09`,
    `${victim.name} \u846C\u8EAB\u4E07\u6D0B\u6012\u6D9B\uFF01\uFF08\u6389\u843D ${dropGold} \u4E24\uFF09`,
    `${victim.name} was claimed by the sea! (${dropGold} taels)`
  );
  world2.pendingEvents.push({
    type: "sink",
    x: victim.x,
    y: 2,
    z: victim.z,
    shipId: attacker?.id,
    targetId: victim.id,
    amount: dropGold,
    text: sinkText.en,
    textI18n: sinkText
  });
  if (victim.isSeaSerpent) {
    const defeatText = trilingual(
      "\u3010\u6EC4\u6D77\u7384\u86DF\u30FB\u842C\u6D0B\u7384\u9C57\u3011\u5DF2\u88AB\u8A0E\u4F10\uFF01\u6240\u6709\u53C3\u6230\u8239\u9577\u7372\u5F97 320 \u5169\u8CDE\u9280\u3001\u8072\u671B +40\u3001\u56DB\u570B\u8072\u671B +15 \u8207\u5BD2\u5317\u5996\u6838 \xD71\uFF01",
      "\u3010\u6CA7\u6D77\u7384\u86DF\u30FB\u4E07\u6D0B\u7384\u9CDE\u3011\u5DF2\u88AB\u8BA8\u4F10\uFF01\u6240\u6709\u53C2\u6218\u8239\u957F\u83B7\u5F97 320 \u4E24\u8D4F\u94F6\u3001\u58F0\u671B +40\u3001\u56DB\u56FD\u58F0\u671B +15 \u4E0E\u5BD2\u5317\u5996\u6838 \xD71\uFF01",
      "Abyssal Sea Serpent slain! All contributing captains earn 320 taels, +40 Renown, +15 Four-Kingdom Rep & 1 Demon Core!"
    );
    world2.pendingEvents.push({
      type: "boss_defeat",
      x: victim.x,
      y: 4,
      z: victim.z,
      shipId: attacker?.id,
      targetId: victim.id,
      amount: 320,
      text: defeatText.en,
      textI18n: defeatText
    });
    for (const [shipId, dmgDealt] of Object.entries(world2.serpentDamageByShip)) {
      if (!dmgDealt || dmgDealt <= 0) continue;
      const contributor = world2.ships.get(shipId);
      if (!contributor || contributor.kind !== "player") continue;
      contributor.treasuryGold += 320;
      contributor.notoriety += 40;
      contributor.demonCores += 1;
      contributor.kingdomRep.republic = (contributor.kingdomRep.republic ?? 0) + 15;
      contributor.kingdomRep.shuntian = (contributor.kingdomRep.shuntian ?? 0) + 15;
      contributor.kingdomRep.moonrise = (contributor.kingdomRep.moonrise ?? 0) + 15;
      contributor.kingdomRep.changfeng = (contributor.kingdomRep.changfeng ?? 0) + 15;
      if (contributor.id !== attacker?.id && contributor.activeQuestId) {
        const quest = QUEST_BY_ID[contributor.activeQuestId];
        if (quest && quest.kind === "bounty" && quest.targetShipKind === "demon") {
          const targetCount = quest.targetCount ?? 1;
          contributor.questProgress = Math.min(targetCount, contributor.questProgress + 1);
        }
      }
      if (contributor.uid) {
        callbacks.onCaptainStateChanged?.(contributor);
      }
    }
    const serpentRelics = [
      { dx: -18, dz: -10, gold: 200 },
      { dx: 18, dz: 12, gold: 200 }
    ];
    for (const d of serpentRelics) {
      spawnFlotsamChest(world2, {
        x: clampNumber(victim.x + d.dx, -WORLD_CLAMP_X + 20, WORLD_CLAMP_X - 20),
        z: clampNumber(victim.z + d.dz, -WORLD_CLAMP_Z + 20, WORLD_CLAMP_Z - 20),
        gold: d.gold,
        isPlunder: false,
        isRelic: true
      });
    }
    world2.serpentDamageByShip = {};
    world2.serpentRespawnTimer = 95;
    world2.ships.delete(victim.id);
  } else if (victim.isBoss) {
    const defeatText = trilingual(
      "\u3010\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8266\u3011\u5DF2\u88AB\u8A0E\u4F10\uFF01\u6240\u6709\u53C3\u6230\u8239\u9577\u7372\u5F97 350 \u5169\u8CDE\u9280\u3001\u8072\u671B +45 \u8207\u5BD2\u5317\u5996\u6838 \xD72\uFF01",
      "\u3010\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8230\u3011\u5DF2\u88AB\u8BA8\u4F10\uFF01\u6240\u6709\u53C2\u6218\u8239\u957F\u83B7\u5F97 350 \u4E24\u8D4F\u94F6\u3001\u58F0\u671B +45 \u4E0E\u5BD2\u5317\u5996\u6838 \xD72\uFF01",
      "Frost-Tail Dreadnought defeated! All contributing captains earn 350 taels, +45 Renown & 2 Demon Cores!"
    );
    world2.pendingEvents.push({
      type: "boss_defeat",
      x: victim.x,
      y: 4,
      z: victim.z,
      shipId: attacker?.id,
      targetId: victim.id,
      amount: 350,
      text: defeatText.en,
      textI18n: defeatText
    });
    for (const [shipId, dmgDealt] of Object.entries(world2.bossDamageByShip)) {
      if (!dmgDealt || dmgDealt <= 0) continue;
      const contributor = world2.ships.get(shipId);
      if (!contributor || contributor.kind !== "player") continue;
      contributor.treasuryGold += 350;
      contributor.notoriety += 45;
      contributor.demonCores += 2;
      contributor.kingdomRep.coalition = (contributor.kingdomRep.coalition ?? 0) + 35;
      contributor.kingdomRep.republic = (contributor.kingdomRep.republic ?? 0) + 10;
      contributor.kingdomRep.shuntian = (contributor.kingdomRep.shuntian ?? 0) + 10;
      contributor.kingdomRep.moonrise = (contributor.kingdomRep.moonrise ?? 0) + 10;
      contributor.kingdomRep.changfeng = (contributor.kingdomRep.changfeng ?? 0) + 10;
      if (contributor.id !== attacker?.id && contributor.activeQuestId) {
        const quest = QUEST_BY_ID[contributor.activeQuestId];
        if (quest && quest.kind === "bounty" && quest.targetShipKind === "demon") {
          const targetCount = quest.targetCount ?? 1;
          contributor.questProgress = Math.min(targetCount, contributor.questProgress + 1);
        }
      }
      if (contributor.uid) {
        callbacks.onCaptainStateChanged?.(contributor);
      }
    }
    const wreckDrops = [
      { dx: -18, dz: -12, gold: 180, isDemonCore: true, isRelic: false },
      { dx: 18, dz: -10, gold: 180, isDemonCore: true, isRelic: false },
      { dx: 0, dz: 20, gold: 220, isDemonCore: false, isRelic: true }
    ];
    for (const d of wreckDrops) {
      spawnFlotsamChest(world2, {
        x: clampNumber(victim.x + d.dx, -WORLD_CLAMP_X + 20, WORLD_CLAMP_X - 20),
        z: clampNumber(victim.z + d.dz, -WORLD_CLAMP_Z + 20, WORLD_CLAMP_Z - 20),
        gold: d.gold,
        isPlunder: !d.isRelic,
        ...d.isDemonCore ? { isDemonCore: true } : {},
        ...d.isRelic ? { isRelic: true } : {}
      });
    }
    world2.bossDamageByShip = {};
    world2.bossRespawnTimer = 90;
    world2.ships.delete(victim.id);
  } else if (victim.wantedBountyId) {
    const wantedDef = WANTED_BOUNTY_BY_ID[victim.wantedBountyId];
    if (wantedDef) {
      if (attacker && attacker.kind === "player") {
        attacker.treasuryGold += wantedDef.rewardSilver;
        attacker.notoriety += wantedDef.rewardNotoriety;
        if (wantedDef.rewardDemonCores > 0) {
          attacker.demonCores += wantedDef.rewardDemonCores;
        }
        adjustKingdomAffinity(attacker, wantedDef.kingdom, 20);
        if (wantedDef.kingdom !== "outlaw") {
          attacker.kingdomRep[wantedDef.kingdom] = (attacker.kingdomRep[wantedDef.kingdom] ?? 0) + 15;
        }
        let grantedMapTw = "";
        let grantedMapCn = "";
        let grantedMapEn = "";
        if (!attacker.activeTreasureMap) {
          const rolled = rollTreasureMap();
          attacker.activeTreasureMap = rolled;
          grantedMapTw = `\u3001\u4E26\u641C\u7372\u85CF\u5BF6\u5716\u3010${rolled.name["zh-TW"]}\u3011`;
          grantedMapCn = `\u3001\u5E76\u641C\u83B7\u85CF\u5B9D\u56FE\u3010${rolled.name["zh-CN"]}\u3011`;
          grantedMapEn = ` & looted Treasure Map [${rolled.name.en}]`;
        }
        const coreTw = wantedDef.rewardDemonCores > 0 ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${wantedDef.rewardDemonCores}` : "";
        const coreCn = wantedDef.rewardDemonCores > 0 ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${wantedDef.rewardDemonCores}` : "";
        const coreEn = wantedDef.rewardDemonCores > 0 ? `, +${wantedDef.rewardDemonCores} Demon Core${wantedDef.rewardDemonCores > 1 ? "s" : ""}` : "";
        const bountyText = trilingual(
          `\u{1F3F4}\u200D\u2620\uFE0F \u61F8\u8CDE\u901A\u7DDD\u65AC\u9996\uFF01${attacker.name} \u64CA\u6F70\u3010${wantedDef.name["zh-TW"]}\u30FB${wantedDef.title["zh-TW"]}\u3011\uFF01\u7372\u5F97\u8CDE\u9280 ${wantedDef.rewardSilver} \u5169\u3001\u8072\u671B +${wantedDef.rewardNotoriety}${coreTw}\u3001${KINGDOM_NAMES[wantedDef.kingdom]["zh-TW"]}\u597D\u611F +20${grantedMapTw}\uFF01`,
          `\u{1F3F4}\u200D\u2620\uFE0F \u60AC\u8D4F\u901A\u7F09\u65A9\u9996\uFF01${attacker.name} \u51FB\u6E83\u3010${wantedDef.name["zh-CN"]}\u30FB${wantedDef.title["zh-CN"]}\u3011\uFF01\u83B7\u5F97\u8D4F\u94F6 ${wantedDef.rewardSilver} \u4E24\u3001\u58F0\u671B +${wantedDef.rewardNotoriety}${coreCn}\u3001${KINGDOM_NAMES[wantedDef.kingdom]["zh-CN"]}\u597D\u611F +20${grantedMapCn}\uFF01`,
          `\u{1F3F4}\u200D\u2620\uFE0F Wanted Bounty Claimed! ${attacker.name} defeated ${wantedDef.name.en} (${wantedDef.title.en})! Earned ${wantedDef.rewardSilver} taels, +${wantedDef.rewardNotoriety} Renown${coreEn}, +20 ${KINGDOM_NAMES[wantedDef.kingdom].en} Affinity${grantedMapEn}!`
        );
        world2.pendingEvents.push({
          type: "bounty_claimed",
          x: victim.x,
          y: 4,
          z: victim.z,
          shipId: attacker.id,
          targetId: victim.id,
          amount: wantedDef.rewardSilver,
          text: bountyText.en,
          textI18n: bountyText
        });
        callbacks.onCaptainStateChanged?.(attacker);
      }
      world2.wantedRespawnTimers.push(WANTED_RESPAWN_DELAY_SEC);
      world2.ships.delete(victim.id);
    }
  }
}
function applyDirectDamage(world2, attacker, target, rawDamage, callbacks) {
  const attackerOfficerBonuses = getCombinedOfficerBonuses(attacker);
  const attackerFigurehead = getActiveFigurehead(attacker);
  const attackerMarqueBossBonus = getMarqueBonuses(attacker)?.longShotBossBonus ?? 0;
  const totalBossBonus = attackerOfficerBonuses.bossDmgBonus + (attackerFigurehead?.bossDmgBonus ?? 0) + attackerMarqueBossBonus;
  const bossMult = (target.isBoss || target.kind === "demon") && totalBossBonus > 0 ? 1 + totalBossBonus : 1;
  const red = damageReductionForShip(target);
  const dmg = Math.max(1, Math.round(rawDamage * bossMult * (1 - red)));
  target.hp = Math.max(0, target.hp - dmg);
  target.lastAttackerId = attacker.id;
  if (target.isSeaSerpent) {
    world2.serpentDamageByShip[attacker.id] = (world2.serpentDamageByShip[attacker.id] ?? 0) + dmg;
  } else if (target.isBoss) {
    world2.bossDamageByShip[attacker.id] = (world2.bossDamageByShip[attacker.id] ?? 0) + dmg;
  }
  world2.pendingEvents.push({
    type: "hit",
    x: target.x,
    y: 3.2,
    z: target.z,
    shipId: attacker.id,
    targetId: target.id,
    amount: dmg
  });
  if (target.hp <= 0) {
    handleShipSunk(world2, attacker, target, callbacks);
  }
  return dmg;
}
function findNearestEnemy(world2, ship, maxRange) {
  let nearest = null;
  let bestDistSq = maxRange * maxRange;
  for (const other of world2.ships.values()) {
    if (!other.alive || other.id === ship.id || other.inSafeHarbor) continue;
    const dx = other.x - ship.x;
    const dz = other.z - ship.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      nearest = other;
    }
  }
  return nearest;
}
function fireBroadside(world2, ship, side) {
  if (!ship.alive) return false;
  if (side === "port" && ship.portCooldown > 0) return false;
  if (side === "starboard" && ship.starboardCooldown > 0) return false;
  const baseReload = reloadTimeForLevel(ship.cannonUpgrade);
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const figurehead = getActiveFigurehead(ship);
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars
  );
  const officerReloadMult = 1 + officerBonuses.reloadBonus;
  const figureheadReloadMult = 1 + (figurehead?.reloadBonus ?? 0);
  const cabinReloadMult = 1 + cabinBonuses.reloadBonus;
  const feastReloadMult = ship.crewFeastTimer > 0 ? 1.15 : 1;
  const reload = baseReload / (officerReloadMult * figureheadReloadMult * cabinReloadMult * feastReloadMult);
  if (side === "port") ship.portCooldown = reload;
  else ship.starboardCooldown = reload;
  const dir = side === "port" ? portVector(ship.heading) : starboardVector(ship.heading);
  const fwd = forwardVector(ship.heading);
  const ammo = ship.ammoType ?? "round";
  const ammoDmgMult = ammo === "chain" ? CHAIN_SHOT_DAMAGE_MULT : ammo === "fire" ? FIRE_SHOT_DAMAGE_MULT : 1;
  const supplyDmgMult = ship.kind === "player" && ship.supplies <= 0 ? 0.85 : 1;
  const dmg = Math.max(
    1,
    Math.round(
      cannonDamageForShip(ship) * getFormationModifiers(ship.formation).dmgMult * ammoDmgMult * supplyDmgMult
    )
  );
  const cannons = Math.max(1, SHIP_CLASSES[ship.shipClass].cannonsPerSide);
  for (let i = 0; i < cannons; i++) {
    const offset = cannons === 1 ? 0 : -6 + 12 * i / (cannons - 1);
    const spread = (Math.random() - 0.5) * 0.08;
    const cosS = Math.cos(spread);
    const sinS = Math.sin(spread);
    const dx = dir.x * cosS - dir.z * sinS;
    const dz = dir.x * sinS + dir.z * cosS;
    world2.projectiles.push({
      id: world2.nextProjectileId++,
      ownerId: ship.id,
      x: ship.x + fwd.x * offset + dir.x * 5.2,
      y: 3.4,
      z: ship.z + fwd.z * offset + dir.z * 5.2,
      vx: dx * BALL_SPEED + fwd.x * ship.speed * 0.35,
      vy: 19 + (Math.random() - 0.5) * 2.2,
      vz: dz * BALL_SPEED + fwd.z * ship.speed * 0.35,
      damage: dmg,
      life: 2.2,
      ammoType: ammo
    });
  }
  ship.heel += side === "port" ? -0.14 : 0.14;
  world2.pendingEvents.push({
    type: "fire",
    x: ship.x + dir.x * 6,
    y: 3.4,
    z: ship.z + dir.z * 6,
    shipId: ship.id,
    side
  });
  return true;
}
function damagePortFort(world2, portId, attacker, damage, callbacks = {}) {
  const port2 = world2.ports.find((p) => p.id === portId);
  const fort = world2.portForts.get(portId);
  if (!port2 || !fort || !attacker.alive) return false;
  if (fort.occupiedByShipId === attacker.id) return false;
  attacker.hostilePorts[portId] = 180;
  adjustPortAffinity(attacker, portId, -25);
  adjustKingdomAffinity(attacker, port2.kingdom, -12);
  const dmg = Math.max(1, Math.round(damage));
  fort.fortHp = Math.max(0, fort.fortHp - dmg);
  const bombardText = trilingual(
    `\u{1F4A5} ${attacker.name} \u7832\u8F5F\u3010${port2.name["zh-TW"]}\u3011\u8981\u585E\uFF01\uFF08\u9632\u79A6\u503C ${Math.round(fort.fortHp)}/${fort.maxFortHp}\uFF09`,
    `\u{1F4A5} ${attacker.name} \u70AE\u8F70\u3010${port2.name["zh-CN"]}\u3011\u8981\u585E\uFF01\uFF08\u9632\u5FA1\u503C ${Math.round(fort.fortHp)}/${fort.maxFortHp}\uFF09`,
    `\u{1F4A5} ${attacker.name} bombarded ${port2.name.en} fort! (HP ${Math.round(fort.fortHp)}/${fort.maxFortHp})`
  );
  world2.pendingEvents.push({
    type: "port_bombard",
    x: port2.x,
    y: 6,
    z: port2.z,
    shipId: attacker.id,
    portId: port2.id,
    targetX: port2.x,
    targetZ: port2.z,
    amount: dmg,
    text: bombardText.en,
    textI18n: bombardText
  });
  if (fort.fortHp <= 0) {
    fort.occupiedByShipId = attacker.id;
    fort.occupiedByName = attacker.name;
    fort.occupyRemainingSec = PORT_OCCUPY_DURATION_SEC;
    fort.fortHp = Math.round(fort.maxFortHp * 0.5);
    delete attacker.hostilePorts[portId];
    attacker.treasuryGold += PORT_CAPTURE_SILVER_REWARD;
    attacker.notoriety += PORT_CAPTURE_NOTORIETY_REWARD;
    const captureText = trilingual(
      `\u{1F3F4} ${attacker.name} \u653B\u514B\u3010${port2.name["zh-TW"]}\u3011\uFF01\u9650\u6642\u4F54\u9818 5 \u5206\u9418\uFF08\u8CDE\u9280 +${PORT_CAPTURE_SILVER_REWARD} \u5169\u3001\u8072\u671B +${PORT_CAPTURE_NOTORIETY_REWARD}\u3001\u514D\u8CBB\u4FEE\u8239\u3001\u8CB7\u8CA8 -15%\uFF0F\u8CE3\u8CA8 +20%\uFF09\uFF01`,
      `\u{1F3F4} ${attacker.name} \u653B\u514B\u3010${port2.name["zh-CN"]}\u3011\uFF01\u9650\u65F6\u5360\u9886 5 \u5206\u949F\uFF08\u8D4F\u94F6 +${PORT_CAPTURE_SILVER_REWARD} \u4E24\u3001\u58F0\u671B +${PORT_CAPTURE_NOTORIETY_REWARD}\u3001\u514D\u8D39\u4FEE\u8239\u3001\u4E70\u8D27 -15%\uFF0F\u5356\u8D27 +20%\uFF09\uFF01`,
      `\u{1F3F4} ${attacker.name} captured ${port2.name.en} for 5 min! (+${PORT_CAPTURE_SILVER_REWARD} taels, +${PORT_CAPTURE_NOTORIETY_REWARD} Renown, Free Repair, -15% Buy / +20% Sell!)`
    );
    world2.pendingEvents.push({
      type: "port_captured",
      x: port2.x,
      y: 8,
      z: port2.z,
      shipId: attacker.id,
      portId: port2.id,
      amount: PORT_CAPTURE_SILVER_REWARD,
      text: captureText.en,
      textI18n: captureText
    });
    callbacks.onCaptainStateChanged?.(attacker);
  }
  return true;
}
function fireLongShot(world2, ship, _callbacks = {}) {
  if (!ship.alive || ship.longShotCd > 0) return false;
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const figurehead = getActiveFigurehead(ship);
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars
  );
  const reloadBonus = officerBonuses.reloadBonus + (figurehead?.reloadBonus ?? 0) + cabinBonuses.reloadBonus + (ship.crewFeastTimer > 0 ? 0.15 : 0);
  ship.longShotCd = LONG_SHOT_COOLDOWN / (1 + reloadBonus);
  const rangeSq = LONG_SHOT_RANGE * LONG_SHOT_RANGE;
  let targetShip = null;
  let bestShipDistSq = rangeSq;
  for (const s of world2.ships.values()) {
    if (s.id === ship.id || !s.alive || s.inSafeHarbor) continue;
    const dx = s.x - ship.x;
    const dz = s.z - ship.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestShipDistSq) {
      bestShipDistSq = dSq;
      targetShip = s;
    }
  }
  let targetPort = null;
  if (!targetShip) {
    let bestPortDistSq = rangeSq;
    for (const port2 of world2.ports) {
      const fort = world2.portForts.get(port2.id);
      if (!fort || fort.occupiedByShipId === ship.id) continue;
      const dx = port2.x - ship.x;
      const dz = port2.z - ship.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= bestPortDistSq) {
        bestPortDistSq = dSq;
        targetPort = port2;
      }
    }
  }
  const fwd = forwardVector(ship.heading);
  let aimX = fwd.x;
  let aimZ = fwd.z;
  let dist = 460;
  let targetPortId;
  if (targetShip) {
    const dx = targetShip.x - ship.x;
    const dz = targetShip.z - ship.z;
    dist = Math.max(1, Math.hypot(dx, dz));
    aimX = dx / dist;
    aimZ = dz / dist;
  } else if (targetPort) {
    const dx = targetPort.x - ship.x;
    const dz = targetPort.z - ship.z;
    dist = Math.max(1, Math.hypot(dx, dz));
    aimX = dx / dist;
    aimZ = dz / dist;
    targetPortId = targetPort.id;
  }
  const shellSpeed = 310;
  const ttl = 2.2;
  const startY = 4.5;
  const tFlight = clampNumber(dist / shellSpeed, 0.25, 2.05);
  const vy = (3 - startY + 0.5 * BALL_GRAVITY * tFlight * tFlight) / tFlight;
  const ammo = ship.ammoType ?? "round";
  const ammoDmgMult = ammo === "chain" ? CHAIN_SHOT_DAMAGE_MULT : ammo === "fire" ? FIRE_SHOT_DAMAGE_MULT : 1;
  const marqueLongShotMult = 1 + (getMarqueBonuses(ship)?.longShotBossBonus ?? 0);
  const dmg = Math.max(
    1,
    Math.round(
      cannonDamageForShip(ship) * 1.15 * marqueLongShotMult * getFormationModifiers(ship.formation).dmgMult * ammoDmgMult
    )
  );
  const perpX = -aimZ;
  const perpZ = aimX;
  for (let i = 0; i < 2; i++) {
    const sideOffset = i === 0 ? -2.2 : 2.2;
    const spread = i === 0 ? -6e-3 : 6e-3;
    const cosS = Math.cos(spread);
    const sinS = Math.sin(spread);
    const dx = aimX * cosS - aimZ * sinS;
    const dz = aimX * sinS + aimZ * cosS;
    world2.projectiles.push({
      id: world2.nextProjectileId++,
      ownerId: ship.id,
      x: ship.x + aimX * 7 + perpX * sideOffset,
      y: startY,
      z: ship.z + aimZ * 7 + perpZ * sideOffset,
      vx: dx * shellSpeed,
      vy,
      vz: dz * shellSpeed,
      damage: dmg,
      life: ttl,
      maxLife: ttl,
      ammoType: ammo,
      isHighArc: true,
      ...targetPortId ? { targetPortId } : {},
      arcProgress: 0
    });
  }
  world2.pendingEvents.push({
    type: "fire",
    x: ship.x + aimX * 7,
    y: startY,
    z: ship.z + aimZ * 7,
    shipId: ship.id,
    ...targetPortId ? { portId: targetPortId } : {}
  });
  return true;
}
var SHIPSIDE_CABIN_SET = /* @__PURE__ */ new Set(["crew_quarters", "gun_deck", "armor_bulkhead"]);
function collectShipsideOfficers(ship) {
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (let i = 0; i < ship.shipCabins.length; i++) {
    if (!SHIPSIDE_CABIN_SET.has(ship.shipCabins[i])) continue;
    const oid = ship.cabinOfficers[i];
    if (oid && OFFICER_DEFS[oid] && !seen.has(oid)) {
      seen.add(oid);
      result.push(oid);
    }
  }
  const gunnerId = ship.officerDeck.gunner;
  if (gunnerId && OFFICER_DEFS[gunnerId] && !seen.has(gunnerId)) {
    seen.add(gunnerId);
    result.push(gunnerId);
  }
  return result;
}
function pickTopBoardingChampion(ship) {
  const officers = collectShipsideOfficers(ship);
  let best = null;
  for (const oid of officers) {
    const officer = OFFICER_DEFS[oid];
    if (!officer) continue;
    const profile = getOfficerMartialProfile(officer);
    const stars = clampNumber(Math.floor(ship.officerStars[oid] ?? 1), 1, MAX_OFFICER_STARS);
    const sectTier = getSectAffinityTier(ship.sectAffinity[profile.sectStyle] ?? 0);
    const bondTier = getOfficerBondTier(ship.officerBonds?.[oid] ?? 0);
    const effectivePower = Math.round(
      profile.martialPower * getOfficerStarMultiplier(stars) * (1 + sectTier.powerBonus) * bondTier.martialMult
    );
    if (!best || effectivePower > best.effectivePower) {
      best = { officer, effectivePower, profile };
    }
  }
  return best;
}
function attemptBoarding(world2, ship, callbacks = {}) {
  if (!ship.alive || ship.inSafeHarbor || ship.boardingCd > 0) return false;
  let target = null;
  let bestDistSq = BOARDING_RANGE * BOARDING_RANGE;
  for (const other of world2.ships.values()) {
    if (other.id === ship.id || !other.alive || other.inSafeHarbor) continue;
    const dx = other.x - ship.x;
    const dz = other.z - ship.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      target = other;
    }
  }
  if (!target) return false;
  const shipsideOfficers = collectShipsideOfficers(ship);
  const champion = shipsideOfficers.length > 0 ? pickTopBoardingChampion(ship) : null;
  let duelResult;
  let duelTextI18n;
  let sectStyle;
  let duelChampName;
  let duelChampIcon;
  let duelChampMartial;
  let duelEnemyName;
  let duelEnemyMartial;
  let duelArtName;
  let champBonusDmg = 0;
  let bonusDuelGold = 0;
  let meleeMult = 1;
  let plunderMult = 1;
  if (champion) {
    const champPower = champion.effectivePower;
    const wantedTargetDef = target.wantedBountyId ? WANTED_BOUNTY_BY_ID[target.wantedBountyId] : void 0;
    let enemyPower;
    if (target.kind === "player") {
      const enemyChamp = pickTopBoardingChampion(target);
      enemyPower = enemyChamp ? enemyChamp.effectivePower : 48;
    } else if (wantedTargetDef) {
      enemyPower = wantedTargetDef.martialPower;
    } else if (target.isBoss || target.isSeaSerpent) {
      enemyPower = 86;
    } else if (target.kind === "demon") {
      enemyPower = 75;
    } else if (target.kind === "pirate") {
      enemyPower = 62;
    } else {
      enemyPower = 48;
    }
    duelChampName = champion.officer.name;
    duelChampIcon = champion.officer.icon;
    duelChampMartial = champPower;
    duelEnemyName = target.name;
    duelEnemyMartial = enemyPower;
    duelArtName = champion.profile.duelArtName;
    sectStyle = champion.profile.sectStyle;
    if (champPower >= enemyPower + 2) {
      duelResult = "win";
      champBonusDmg = clampNumber(Math.round(26 + (champPower - enemyPower) * 0.65), 26, 52);
      meleeMult = 1.35;
      plunderMult = 1.4;
      switch (champion.profile.sectStyle) {
        case "tiangong_volley":
          target.burnTimer = Math.max(target.burnTimer, 4);
          break;
        case "blacktide_fury":
          ship.hp = Math.min(ship.maxHp, ship.hp + 18);
          break;
        case "thunderbolt_blast":
        case "qimen_wind":
          target.sailCrippleTimer = Math.max(target.sailCrippleTimer, 4.5);
          break;
        case "wealth_aura":
          bonusDuelGold = 30;
          break;
        case "shushan_thunder":
        case "kagemoon_slash":
          champBonusDmg += 16;
          break;
      }
      adjustSectAffinity(ship, champion.profile.sectStyle, 3);
      duelTextI18n = trilingual(
        `\u2694\uFE0F \u6B66\u5C07\u55AE\u6311\uFF01\u3010${champion.officer.name["zh-TW"]}\u30FB\u6B66\u529B ${champPower}\u3011\u65BD\u5C55${champion.profile.duelArtName["zh-TW"]}\u5927\u52DD\u6575\u5C07\uFF01\u5168\u8ECD\u58EB\u6C23\u6CB8\u9A30\uFF01`,
        `\u2694\uFE0F \u6B66\u5C06\u5355\u6311\uFF01\u3010${champion.officer.name["zh-CN"]}\u30FB\u6B66\u529B ${champPower}\u3011\u65BD\u5C55${champion.profile.duelArtName["zh-CN"]}\u5927\u80DC\u654C\u5C06\uFF01\u5168\u519B\u58EB\u6C14\u6CB8\u817E\uFF01`,
        `\u2694\uFE0F Champion Duel! [${champion.officer.name.en} \xB7 Martial ${champPower}] unleashed ${champion.profile.duelArtName.en} and crushed the enemy champion! Morale surges!`
      );
    } else if (champPower <= enemyPower - 8) {
      duelResult = "loss";
      meleeMult = 0.85;
      ship.hp = Math.max(1, ship.hp - 10);
      duelTextI18n = trilingual(
        `\u2694\uFE0F \u6B66\u5C07\u55AE\u6311\uFF01\u3010${champion.officer.name["zh-TW"]}\u30FB\u6B66\u529B ${champPower}\u3011\u8FCE\u6230\u6575\u5C07\uFF08\u6B66\u529B ${enemyPower}\uFF09\u60DC\u6557\u8CA0\u50B7\uFF0C\u5168\u8ECD\u4ECD\u596E\u52C7\u6BBA\u4E0A\u6575\u8237\uFF01`,
        `\u2694\uFE0F \u6B66\u5C06\u5355\u6311\uFF01\u3010${champion.officer.name["zh-CN"]}\u30FB\u6B66\u529B ${champPower}\u3011\u8FCE\u6218\u654C\u5C06\uFF08\u6B66\u529B ${enemyPower}\uFF09\u60DC\u8D25\u8D1F\u4F24\uFF0C\u5168\u519B\u4ECD\u594B\u52C7\u6740\u4E0A\u654C\u8237\uFF01`,
        `\u2694\uFE0F Champion Duel! [${champion.officer.name.en} \xB7 Martial ${champPower}] was bested by the enemy champion (${enemyPower}), yet the crew storms aboard!`
      );
    } else {
      duelResult = "draw";
      meleeMult = 1.12;
      plunderMult = 1.1;
      duelTextI18n = trilingual(
        `\u2694\uFE0F \u6B66\u5C07\u55AE\u6311\uFF01\u3010${champion.officer.name["zh-TW"]}\u30FB\u6B66\u529B ${champPower}\u3011\u4EE5${champion.profile.duelArtName["zh-TW"]}\u8207\u6575\u5C07\u6FC0\u6230\u5E73\u624B\uFF01\u773E\u8ECD\u8D81\u52E2\u885D\u92D2\uFF01`,
        `\u2694\uFE0F \u6B66\u5C06\u5355\u6311\uFF01\u3010${champion.officer.name["zh-CN"]}\u30FB\u6B66\u529B ${champPower}\u3011\u4EE5${champion.profile.duelArtName["zh-CN"]}\u4E0E\u654C\u5C06\u6FC0\u6218\u5E73\u624B\uFF01\u4F17\u519B\u8D81\u52BF\u51B2\u950B\uFF01`,
        `\u2694\uFE0F Champion Duel! [${champion.officer.name.en} \xB7 Martial ${champPower}] matched the enemy champion with ${champion.profile.duelArtName.en}! All hands charge!`
      );
    }
  }
  let activeOfficerCount = OFFICER_SLOTS.filter((slot) => ship.officerDeck[slot] !== null).length;
  if (activeOfficerCount === 0 && ship.activeOfficerId) {
    activeOfficerCount = 1;
  }
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars
  );
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const base = 34 + ship.crew.length * 10 + (activeOfficerCount + shipsideOfficers.length) * 8;
  const meleeDmg = Math.round(
    base * (1 + cabinBonuses.plunderBonus + officerBonuses.cannonDmgBonus + (getMarqueBonuses(ship)?.plunderBonus ?? 0)) * meleeMult
  );
  const boardingDmg = meleeDmg + champBonusDmg;
  const stolen = Math.round((20 + Math.min(45, target.maxHp * 0.12)) * plunderMultiplier(ship) * plunderMult) + bonusDuelGold;
  ship.treasuryGold += stolen;
  target.sailCrippleTimer = Math.max(target.sailCrippleTimer, 2.5);
  ship.boardingCd = BOARDING_COOLDOWN;
  applyDirectDamage(world2, ship, target, boardingDmg, callbacks);
  const clashText = champion ? trilingual(
    `\u{1F3F4}\u200D\u2620\uFE0F \u4E00\u64C1\u800C\u4E0A\uFF01${ship.name} \u773E\u5C07\u58EB\u6BBA\u4E0A ${target.name} \u7532\u677F\uFF0C\u65AC\u7372 ${boardingDmg} \u50B7\u4E26\u52AB\u63A0 ${stolen} \u5169\u767D\u9280\uFF01`,
    `\u{1F3F4}\u200D\u2620\uFE0F \u4E00\u62E5\u800C\u4E0A\uFF01${ship.name} \u4F17\u5C06\u58EB\u6740\u4E0A ${target.name} \u7532\u677F\uFF0C\u65A9\u83B7 ${boardingDmg} \u4F24\u5E76\u52AB\u63A0 ${stolen} \u4E24\u767D\u94F6\uFF01`,
    `\u{1F3F4}\u200D\u2620\uFE0F All-Out Melee! ${ship.name} swarmed ${target.name}'s deck for ${boardingDmg} dmg & plundered ${stolen} taels!`
  ) : trilingual(
    `\u2694\uFE0F ${ship.name} \u767C\u52D5\u63A5\u8237\u767D\u5203\u6230\uFF01\u91CD\u5275 ${target.name} \u4E26\u52AB\u63A0 ${stolen} \u5169\u767D\u9280\uFF01`,
    `\u2694\uFE0F ${ship.name} \u53D1\u52A8\u63A5\u8237\u767D\u5203\u6218\uFF01\u91CD\u521B ${target.name} \u5E76\u52AB\u63A0 ${stolen} \u4E24\u767D\u94F6\uFF01`,
    `\u2694\uFE0F ${ship.name} boarded ${target.name}! Heavy melee damage & plundered ${stolen} taels!`
  );
  world2.pendingEvents.push({
    type: "boarding_clash",
    x: ship.x,
    y: 3.5,
    z: ship.z,
    shipId: ship.id,
    targetId: target.id,
    targetX: target.x,
    targetZ: target.z,
    amount: stolen,
    text: clashText.en,
    textI18n: clashText,
    ...duelResult ? { duelResult } : {},
    ...duelTextI18n ? { duelText: duelTextI18n.en, duelTextI18n } : {},
    ...sectStyle ? { sectStyle } : {},
    ...duelChampName ? { duelChampName } : {},
    ...duelChampIcon ? { duelChampIcon } : {},
    ...duelChampMartial !== void 0 ? { duelChampMartial } : {},
    ...duelEnemyName ? { duelEnemyName } : {},
    ...duelEnemyMartial !== void 0 ? { duelEnemyMartial } : {},
    ...duelArtName ? { duelArtName } : {},
    meleeDamage: boardingDmg
  });
  callbacks.onCaptainStateChanged?.(ship);
  return true;
}
function activateSectSkill(world2, ship, callbacks = {}) {
  if (!ship.alive) return { ok: false, error: "Ship is sunk." };
  if (!ship.sectSkill) return { ok: false, error: "No active sect skill equipped." };
  const skill = SECT_SKILLS[ship.sectSkill];
  if (!skill || skill.passive) return { ok: false, error: "Selected sect skill is passive." };
  if (ship.skillCooldown > 0) return { ok: false, error: "Sect skill is on cooldown." };
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars
  );
  const sectTier = getSectAffinityTier(ship.sectAffinity[ship.sectSkill] ?? 0);
  const marqueCdReduction = getMarqueBonuses(ship)?.skillCdReduction ?? 0;
  const skillCdMult = Math.max(
    0.25,
    1 - officerBonuses.skillCdBonus - cabinBonuses.skillCdBonus - sectTier.cdReduction - marqueCdReduction
  );
  ship.skillCooldown = skill.cooldown * skillCdMult;
  const vetMult = veteranMultiplier(ship);
  const powerMult = 1 + sectTier.powerBonus;
  adjustSectAffinity(ship, ship.sectSkill, 2);
  let eventX = ship.x;
  let eventZ = ship.z;
  let targetId;
  let totalDmg = 0;
  switch (ship.sectSkill) {
    case "tiangong_volley": {
      const target = findNearestEnemy(world2, ship, 210);
      if (target) {
        eventX = target.x;
        eventZ = target.z;
        targetId = target.id;
        totalDmg = applyDirectDamage(world2, ship, target, 45 * vetMult * powerMult, callbacks);
      }
      break;
    }
    case "shushan_thunder": {
      const target = findNearestEnemy(world2, ship, 220);
      if (target) {
        eventX = target.x;
        eventZ = target.z;
        targetId = target.id;
        totalDmg = applyDirectDamage(world2, ship, target, 55 * vetMult * powerMult, callbacks);
      }
      break;
    }
    case "qimen_wind": {
      ship.windBuffTimer = 6 * powerMult;
      break;
    }
    case "kagemoon_slash": {
      const target = findNearestEnemy(world2, ship, 155);
      if (target) {
        eventX = target.x;
        eventZ = target.z;
        targetId = target.id;
        target.speed *= 0.35;
        totalDmg = applyDirectDamage(world2, ship, target, 60 * vetMult * powerMult, callbacks);
      }
      break;
    }
    case "thunderbolt_blast": {
      const rangeSq = 165 * 165;
      for (const other of world2.ships.values()) {
        if (!other.alive || other.id === ship.id || other.inSafeHarbor) continue;
        const dx = other.x - ship.x;
        const dz = other.z - ship.z;
        if (dx * dx + dz * dz <= rangeSq) {
          totalDmg += applyDirectDamage(world2, ship, other, 50 * vetMult * powerMult, callbacks);
        }
      }
      break;
    }
    case "blacktide_fury": {
      ship.portCooldown = 0;
      ship.starboardCooldown = 0;
      ship.hp = Math.min(ship.maxHp, ship.hp + Math.round(28 * powerMult));
      const rangeSq = 130 * 130;
      for (const other of world2.ships.values()) {
        if (!other.alive || other.id === ship.id || other.inSafeHarbor) continue;
        const dx = other.x - ship.x;
        const dz = other.z - ship.z;
        if (dx * dx + dz * dz <= rangeSq) {
          totalDmg += applyDirectDamage(world2, ship, other, 32 * vetMult * powerMult, callbacks);
        }
      }
      break;
    }
    default:
      break;
  }
  world2.pendingEvents.push({
    type: "sect_skill",
    x: eventX,
    y: 4,
    z: eventZ,
    shipId: ship.id,
    targetId,
    skillId: ship.sectSkill,
    amount: totalDmg > 0 ? totalDmg : void 0,
    text: skill.name.en,
    textI18n: skill.name
  });
  return { ok: true };
}
function chooseAutoSide(world2, ship) {
  let nearestDist = Infinity;
  let chosen = ship.starboardCooldown <= ship.portCooldown ? "starboard" : "port";
  const star = starboardVector(ship.heading);
  for (const other of world2.ships.values()) {
    if (other.id === ship.id || !other.alive || other.inSafeHarbor) continue;
    const dx = other.x - ship.x;
    const dz = other.z - ship.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < nearestDist && d2 < 420 * 420) {
      nearestDist = d2;
      const dotStar = dx * star.x + dz * star.z;
      const desired = dotStar >= 0 ? "starboard" : "port";
      if (desired === "starboard" && ship.starboardCooldown <= 0) chosen = "starboard";
      else if (desired === "port" && ship.portCooldown <= 0) chosen = "port";
      else chosen = desired;
    }
  }
  return chosen;
}
function applyUpgrade(ship, kind) {
  const current = kind === "hull" ? ship.hullUpgrade : kind === "cannon" ? ship.cannonUpgrade : ship.sailUpgrade;
  if (current >= UPGRADE_MAX_LEVEL) {
    return { ok: false, cost: 0, level: current, error: "Already at max level (5)." };
  }
  const cost = upgradeCost(current);
  if (ship.treasuryGold < cost) {
    return { ok: false, cost, level: current, error: `Need ${cost} taels silver.` };
  }
  ship.treasuryGold -= cost;
  const next = current + 1;
  if (kind === "hull") {
    ship.hullUpgrade = next;
    ship.maxHp = maxHpForShip(
      ship.shipClass,
      next,
      ship.activeFigureheadId,
      ship.shipCabins,
      ship.cabinOfficers,
      ship.officerStars,
      ship.escorts,
      ship.marqueKingdom
    );
    ship.hp = Math.min(ship.maxHp, ship.hp + HP_PER_HULL_LVL);
  } else if (kind === "cannon") {
    ship.cannonUpgrade = next;
  } else {
    ship.sailUpgrade = next;
  }
  return { ok: true, cost, level: next };
}
function triggerGatherSupplies(world2, shipId, _nowMs = Date.now()) {
  const ship = world2.ships.get(shipId);
  if (!ship || !ship.alive || ship.kind !== "player") {
    return {
      ok: false,
      messageI18n: trilingual("\u7121\u6CD5\u63A1\u96C6\u88DC\u7D66\u3002", "\u65E0\u6CD5\u91C7\u96C6\u8865\u7ED9\u3002", "Cannot forage supplies.")
    };
  }
  if (ship.supplyGatherCooldown > 0) {
    const rem = Math.ceil(ship.supplyGatherCooldown);
    return {
      ok: false,
      messageI18n: trilingual(
        `\u6D77\u4E0A\u63A1\u96C6\u51B7\u537B\u4E2D\uFF08\u5C1A\u9918 ${rem} \u79D2\uFF09\u3002`,
        `\u6D77\u4E0A\u91C7\u96C6\u51B7\u5374\u4E2D\uFF08\u5C1A\u4F59 ${rem} \u79D2\uFF09\u3002`,
        `Sea foraging on cooldown (${rem}s remaining).`
      )
    };
  }
  const isWetWeather = world2.weather === "monsoon" || world2.weather === "storm";
  const baseGain = isWetWeather ? 40 : 25;
  ship.maxSupplies = getShipMaxSupplies(ship);
  const before = ship.supplies;
  ship.supplies = Math.min(ship.maxSupplies, ship.supplies + baseGain);
  const gained = Math.round(ship.supplies - before);
  ship.supplyGatherCooldown = SUPPLY_GATHER_COOLDOWN;
  const messageI18n = isWetWeather ? trilingual(
    `\u{1F327}\uFE0F \u8D81\u8457\u98A8\u96E8\u6536\u96C6\u96E8\u6C34\u4E26\u6355\u7372\u6D77\u9B5A\uFF0C\u8266\u968A\u88DC\u7D66 +${gained}\uFF01`,
    `\u{1F327}\uFE0F \u8D81\u7740\u98CE\u96E8\u6536\u96C6\u96E8\u6C34\u5E76\u6355\u83B7\u6D77\u9C7C\uFF0C\u8230\u961F\u8865\u7ED9 +${gained}\uFF01`,
    `\u{1F327}\uFE0F Harvested rainwater & storm catch! Fleet supplies +${gained}!`
  ) : trilingual(
    `\u{1F3A3} \u8266\u968A\u65BC\u6D77\u4E0A\u5782\u91E3\u63A1\u96C6\u6DE1\u6C34\uFF0C\u88DC\u7D66 +${gained}\uFF01`,
    `\u{1F3A3} \u8230\u961F\u4E8E\u6D77\u4E0A\u5782\u9493\u91C7\u96C6\u6DE1\u6C34\uFF0C\u8865\u7ED9 +${gained}\uFF01`,
    `\u{1F3A3} Foraged fish & fresh water at sea! Fleet supplies +${gained}!`
  );
  world2.pendingEvents.push({
    type: "supplies_gathered",
    x: ship.x,
    y: 4,
    z: ship.z,
    shipId: ship.id,
    amount: gained,
    text: messageI18n.en,
    textI18n: messageI18n
  });
  return { ok: true, gained, messageI18n };
}
function applyPortAction(world2, ship, payload, callbacks = {}, nowMs = Date.now()) {
  if (payload.action === "set_formation") {
    const f = payload.formation;
    if (f !== "line" && f !== "wedge" && f !== "crane") {
      return { ok: false, error: "Invalid fleet formation." };
    }
    ship.formation = f;
    const messageI18n = f === "line" ? trilingual(
      "\u5DF2\u5207\u63DB\u8266\u968A\u9663\u578B\uFF1A\u3010\u4E00\u5B57\u9577\u86C7\u9663\u3011\uFF08\u822A\u901F +12%\uFF09",
      "\u5DF2\u5207\u6362\u8230\u961F\u9635\u578B\uFF1A\u3010\u4E00\u5B57\u957F\u86C7\u9635\u3011\uFF08\u822A\u901F +12%\uFF09",
      "Fleet formation set: Line Astern (+12% Speed)"
    ) : f === "wedge" ? trilingual(
      "\u5DF2\u5207\u63DB\u8266\u968A\u9663\u578B\uFF1A\u3010\u92D2\u77E2\u7A81\u64CA\u9663\u3011\uFF08\u7832\u706B\u50B7\u5BB3 +15%\uFF0C\u822A\u901F -8%\uFF09",
      "\u5DF2\u5207\u6362\u8230\u961F\u9635\u578B\uFF1A\u3010\u950B\u77E2\u7A81\u51FB\u9635\u3011\uFF08\u70AE\u706B\u4F24\u5BB3 +15%\uFF0C\u822A\u901F -8%\uFF09",
      "Fleet formation set: Wedge Assault (+15% Cannon DMG, -8% Speed)"
    ) : trilingual(
      "\u5DF2\u5207\u63DB\u8266\u968A\u9663\u578B\uFF1A\u3010\u9DB4\u7FFC\u9632\u79A6\u9663\u3011\uFF08\u6E1B\u50B7 +15%\uFF0C\u822A\u901F -6%\uFF09",
      "\u5DF2\u5207\u6362\u8230\u961F\u9635\u578B\uFF1A\u3010\u9E64\u7FFC\u9632\u5FA1\u9635\u3011\uFF08\u51CF\u4F24 +15%\uFF0C\u822A\u901F -6%\uFF09",
      "Fleet formation set: Crane Wing (+15% DMG Reduction, -6% Speed)"
    );
    return { ok: true, messageI18n };
  }
  const port2 = findNearestDockablePort(ship.x, ship.z, world2.ports);
  switch (payload.action) {
    case "buy_good": {
      if (!port2) return { ok: false, error: "Must be docked at a port to trade." };
      const goodId = payload.goodId;
      const good = goodId ? TRADE_GOODS[goodId] : void 0;
      if (!goodId || !good) return { ok: false, error: "Unknown trade good." };
      const qty = Math.floor(payload.qty ?? 1);
      if (!Number.isFinite(qty) || qty < 1 || qty > ship.cargoCap) {
        return { ok: false, error: "Invalid trade quantity." };
      }
      if (cargoUsedCount(ship.cargoItems) + qty > ship.cargoCap) {
        return { ok: false, error: "Insufficient cargo hold space." };
      }
      const portRep = ship.kingdomRep[port2.kingdom] ?? 0;
      const portInvestLv = ship.portInvestments[port2.id] ?? 0;
      const isOccupier = world2.portForts.get(port2.id)?.occupiedByShipId === ship.id;
      const baseBuyUnit = getPortBuyPrice(port2, goodId, portRep, portInvestLv);
      const rawBuyAffMod = getAffinityTier(ship.portAffinity[port2.id] ?? 0).priceMod + getAffinityTier(ship.kingdomAffinity[port2.kingdom] ?? 0).priceMod * 0.5;
      const buyAffMod = isOccupier ? Math.max(0, rawBuyAffMod) : rawBuyAffMod;
      const affBuyUnit = buyAffMod !== 0 ? Math.max(1, Math.round(baseBuyUnit * (1 - buyAffMod))) : baseBuyUnit;
      const unitBuyPrice = isOccupier ? Math.max(1, Math.round(affBuyUnit * 0.85)) : affBuyUnit;
      const total = unitBuyPrice * qty;
      if (ship.treasuryGold < total) {
        return { ok: false, error: `Need ${total} taels silver.` };
      }
      ship.treasuryGold -= total;
      ship.cargoItems[goodId] = (ship.cargoItems[goodId] ?? 0) + qty;
      adjustPortAffinity(ship, port2.id, 2);
      adjustKingdomAffinity(ship, port2.kingdom, 1);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u4EE5 ${total} \u5169\u8CFC\u5F97\u3010${good.name["zh-TW"]}\u3011\xD7${qty}`,
          `\u4EE5 ${total} \u4E24\u8D2D\u5F97\u3010${good.name["zh-CN"]}\u3011\xD7${qty}`,
          `Bought ${good.name.en} \xD7${qty} for ${total} taels`
        )
      };
    }
    case "sell_good": {
      if (!port2) return { ok: false, error: "Must be docked at a port to trade." };
      const goodId = payload.goodId;
      const good = goodId ? TRADE_GOODS[goodId] : void 0;
      if (!goodId || !good) return { ok: false, error: "Unknown trade good." };
      const owned = ship.cargoItems[goodId] ?? 0;
      if (owned <= 0) return { ok: false, error: "You do not carry this trade good." };
      const reqQty = payload.qty ?? 1;
      const sellQty = reqQty >= 999 ? owned : Math.min(owned, Math.max(1, Math.floor(reqQty)));
      const hasWealthAura = ship.learnedSkills.includes("wealth_aura");
      const portRep = ship.kingdomRep[port2.kingdom] ?? 0;
      const officerSellBonus = getCombinedOfficerBonuses(ship).tradeSellBonus;
      const figureheadSellBonus = getActiveFigurehead(ship)?.tradeSellBonus ?? 0;
      const marqueSellBonus = getMarqueBonuses(ship)?.tradeSellBonus ?? 0;
      const totalSellBonus = officerSellBonus + figureheadSellBonus + marqueSellBonus;
      const portInvestLv = ship.portInvestments[port2.id] ?? 0;
      const isOccupier = world2.portForts.get(port2.id)?.occupiedByShipId === ship.id;
      const baseSellUnit = getPortSellPrice(
        port2,
        goodId,
        hasWealthAura,
        world2.marketEvent,
        portRep,
        totalSellBonus,
        portInvestLv
      );
      const rawSellAffMod = getAffinityTier(ship.portAffinity[port2.id] ?? 0).priceMod + getAffinityTier(ship.kingdomAffinity[port2.kingdom] ?? 0).priceMod * 0.5;
      const sellAffMod = isOccupier ? Math.max(0, rawSellAffMod) : rawSellAffMod;
      const affSellUnit = sellAffMod !== 0 ? Math.max(1, Math.round(baseSellUnit * (1 + sellAffMod))) : baseSellUnit;
      const unitSellPrice = isOccupier ? Math.max(1, Math.round(affSellUnit * 1.2)) : affSellUnit;
      const total = unitSellPrice * sellQty;
      const renownGain = Math.floor(total / 25);
      const repGain = Math.max(1, Math.min(8, sellQty));
      ship.treasuryGold += total;
      const remaining = owned - sellQty;
      if (remaining <= 0) delete ship.cargoItems[goodId];
      else ship.cargoItems[goodId] = remaining;
      ship.notoriety += renownGain;
      ship.kingdomRep[port2.kingdom] = (ship.kingdomRep[port2.kingdom] ?? 0) + repGain;
      adjustPortAffinity(ship, port2.id, 2);
      adjustKingdomAffinity(ship, port2.kingdom, 1);
      if (ship.activeQuestId) {
        const quest = QUEST_BY_ID[ship.activeQuestId];
        if (quest && quest.kind === "trade" && quest.targetPortId === port2.id && quest.goodId === goodId) {
          const needed = quest.goodQty ?? 1;
          ship.questProgress = Math.min(needed, ship.questProgress + sellQty);
        }
      }
      return {
        ok: true,
        messageI18n: trilingual(
          `\u552E\u51FA\u3010${good.name["zh-TW"]}\u3011\xD7${sellQty}\uFF0C\u7372\u9280 ${total} \u5169${renownGain > 0 ? `\uFF08\u8072\u671B +${renownGain}\uFF09` : ""}`,
          `\u552E\u51FA\u3010${good.name["zh-CN"]}\u3011\xD7${sellQty}\uFF0C\u83B7\u94F6 ${total} \u4E24${renownGain > 0 ? `\uFF08\u58F0\u671B +${renownGain}\uFF09` : ""}`,
          `Sold ${good.name.en} \xD7${sellQty} for ${total} taels${renownGain > 0 ? ` (+${renownGain} Renown)` : ""}`
        )
      };
    }
    case "buy_ship": {
      if (!port2) return { ok: false, error: "Must be docked at a port with a shipyard." };
      if (!portHasShipyard(port2.id)) {
        return { ok: false, error: "This port does not have a shipyard." };
      }
      const nextClass = payload.shipClass;
      const newDef = nextClass ? SHIP_CLASSES[nextClass] : void 0;
      if (!nextClass || !newDef) return { ok: false, error: "Invalid ship class." };
      if (ship.shipClass === nextClass) {
        return { ok: false, error: "You already command this vessel class." };
      }
      const nextCabins = ship.shipCabins.slice(0, newDef.cabinSlots);
      const nextCabinOfficers = ship.cabinOfficers.slice(0, nextCabins.length);
      const nextCargoCap = cargoCapForShip(
        newDef.id,
        ship.escorts,
        ship.activeOfficerId,
        ship.officerDeck,
        ship.officerStars,
        nextCabins,
        nextCabinOfficers
      );
      if (cargoUsedCount(ship.cargoItems) > nextCargoCap) {
        return { ok: false, error: "Current cargo exceeds the new vessel capacity." };
      }
      const tradeIn = Math.round(SHIP_CLASSES[ship.shipClass].cost * 0.5);
      const netCost = Math.max(0, newDef.cost - tradeIn);
      if (ship.treasuryGold < netCost) {
        return { ok: false, error: `Need ${netCost} taels silver (after trade-in).` };
      }
      ship.treasuryGold -= netCost;
      ship.shipClass = newDef.id;
      ship.shipCabins = nextCabins;
      ship.cabinOfficers = nextCabinOfficers;
      ship.cargoCap = nextCargoCap;
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length > ship.crewCap) {
        ship.crew = ship.crew.slice(0, ship.crewCap);
      }
      ship.maxHp = maxHpForShip(
        newDef.id,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      ship.hp = ship.maxHp;
      ship.maxSupplies = getShipMaxSupplies(ship);
      ship.supplies = Math.min(ship.maxSupplies, ship.supplies);
      const msg = trilingual(
        `\u5DF2\u63DB\u8CFC\u65B0\u8266\u3010${newDef.name["zh-TW"]}\u3011\uFF08\u6DE8\u4ED8 ${netCost} \u5169\uFF09`,
        `\u5DF2\u6362\u8D2D\u65B0\u8230\u3010${newDef.name["zh-CN"]}\u3011\uFF08\u51C0\u4ED8 ${netCost} \u4E24\uFF09`,
        `Commissioned ${newDef.name.en} (net ${netCost} taels)`
      );
      const event = {
        type: "upgrade",
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: netCost,
        text: msg.en,
        textI18n: msg
      };
      world2.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }
    case "upgrade": {
      if (!port2 && !ship.inSafeHarbor) {
        return { ok: false, error: "Must be in a safe harbor or docked port to upgrade." };
      }
      const kind = payload.upgradeKind;
      if (kind !== "hull" && kind !== "cannon" && kind !== "sail") {
        return { ok: false, error: "Invalid upgrade kind." };
      }
      const res = applyUpgrade(ship, kind);
      if (!res.ok) return { ok: false, error: res.error };
      const msg = trilingual(
        `\u8239\u8266\u5F37\u5316\u5B8C\u6210\uFF08Lv.${res.level}\uFF0C\u82B1\u8CBB ${res.cost} \u5169\uFF09`,
        `\u8239\u8230\u5F3A\u5316\u5B8C\u6210\uFF08Lv.${res.level}\uFF0C\u82B1\u8D39 ${res.cost} \u4E24\uFF09`,
        `Ship upgraded to Lv.${res.level} (${res.cost} taels)`
      );
      const event = {
        type: "upgrade",
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: res.cost,
        text: msg.en,
        textI18n: msg
      };
      world2.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }
    case "repair_hull": {
      if (!port2) return { ok: false, error: "Must be docked at a port to repair hull." };
      if (ship.hp >= ship.maxHp) {
        return { ok: false, error: "Hull is already at full integrity." };
      }
      const isOccupier = world2.portForts.get(port2.id)?.occupiedByShipId === ship.id;
      const freeRepair = isOccupier || getKingdomRank(ship.kingdomRep[port2.kingdom] ?? 0).freeRepair || (ship.portInvestments[port2.id] ?? 0) >= MAX_PORT_INVEST_LEVEL;
      const cost = repairHullCost(ship, freeRepair);
      if (ship.treasuryGold < cost) {
        return { ok: false, error: "Not enough silver in treasury." };
      }
      ship.treasuryGold -= cost;
      ship.hp = ship.maxHp;
      const msg = trilingual(
        `\u8239\u9AD4\u5DF2\u65BC ${port2.name["zh-TW"]} \u4FEE\u88DC\u5B8C\u597D\uFF01`,
        `\u8239\u4F53\u5DF2\u4E8E ${port2.name["zh-CN"]} \u4FEE\u8865\u5B8C\u597D\uFF01`,
        `Hull fully repaired at ${port2.name.en}!`
      );
      const event = {
        type: "upgrade",
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: cost,
        text: msg.en,
        textI18n: msg
      };
      world2.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }
    case "hire_crew": {
      if (!port2) return { ok: false, error: "Must be docked at a port to recruit crew." };
      const crewId = payload.crewId;
      const def = crewId ? CREW_DEFS[crewId] : void 0;
      if (!crewId || !def) return { ok: false, error: "Unknown crew specialty." };
      if (def.onlyPortId && port2.id !== def.onlyPortId) {
        return { ok: false, error: "This crew can only be recruited at their home port." };
      }
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length >= ship.crewCap) {
        return { ok: false, error: "Crew quarters are full." };
      }
      if (ship.treasuryGold < def.cost) {
        return { ok: false, error: `Need ${def.cost} taels silver.` };
      }
      ship.treasuryGold -= def.cost;
      ship.crew.push(def.id);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u62DB\u52DF\u3010${def.name["zh-TW"]}\u3011\uFF08${def.bonusLabel["zh-TW"]}\uFF09`,
          `\u5DF2\u62DB\u52DF\u3010${def.name["zh-CN"]}\u3011\uFF08${def.bonusLabel["zh-CN"]}\uFF09`,
          `Recruited ${def.name.en} (${def.bonusLabel.en})`
        )
      };
    }
    case "dismiss_crew": {
      if (!port2) return { ok: false, error: "Must be docked at a port to dismiss crew." };
      const crewId = payload.crewId;
      const def = crewId ? CREW_DEFS[crewId] : void 0;
      if (!crewId || !def) return { ok: false, error: "Unknown crew specialty." };
      const idx = ship.crew.indexOf(crewId);
      if (idx < 0) return { ok: false, error: "No crew member of that type aboard." };
      ship.crew.splice(idx, 1);
      const refund = Math.round(def.cost * 0.4);
      ship.treasuryGold += refund;
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u9063\u6563\u3010${def.name["zh-TW"]}\u3011\uFF0C\u9000\u56DE\u9063\u6563\u9280 ${refund} \u5169`,
          `\u5DF2\u9063\u6563\u3010${def.name["zh-CN"]}\u3011\uFF0C\u9000\u56DE\u9063\u6563\u94F6 ${refund} \u4E24`,
          `Dismissed ${def.name.en}, refunded ${refund} taels`
        )
      };
    }
    case "recruit_officer": {
      if (!port2) return { ok: false, error: "Must be docked at a port to recruit an officer." };
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : void 0;
      if (!officerId || !officer) return { ok: false, error: "Unknown naval officer." };
      if (port2.id !== officer.homePortId) {
        const homePort = PORT_BY_ID[officer.homePortId];
        const homeLabel = homePort ? homePort.name.en : officer.homePortId;
        return {
          ok: false,
          error: `${officer.name.en} can only be recruited at ${homeLabel}.`
        };
      }
      if (ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: "This naval officer has already been recruited." };
      }
      const unlockStatus = checkOfficerUnlock(ship, officer);
      if (!unlockStatus.unlocked) {
        return {
          ok: false,
          error: "You must complete this officer\u2019s unlock trial first.",
          messageI18n: {
            "zh-TW": "\u{1F512} \u5C1A\u672A\u901A\u904E\u6B64\u540D\u5C07\u7684\u89E3\u9396\u8A66\u7149\uFF0C\u7121\u6CD5\u62DB\u52DF\uFF01",
            "zh-CN": "\u{1F512} \u5C1A\u672A\u901A\u8FC7\u6B64\u540D\u5C06\u7684\u89E3\u9501\u8BD5\u70BC\uFF0C\u65E0\u6CD5\u62DB\u52DF\uFF01",
            en: "\u{1F512} Complete this officer\u2019s unlock quest before recruiting!"
          }
        };
      }
      if (ship.treasuryGold < officer.cost) {
        return { ok: false, error: `Need ${officer.cost} taels silver.` };
      }
      ship.treasuryGold -= officer.cost;
      ship.recruitedOfficers.push(officer.id);
      ship.officerStars[officer.id] = 1;
      const emptySlot = OFFICER_SLOTS.find((slot) => ship.officerDeck[slot] === null);
      if (emptySlot) {
        ship.officerDeck[emptySlot] = officer.id;
      }
      ship.activeOfficerId = syncActiveOfficerId(ship.officerDeck);
      ship.cargoCap = getShipCargoCapacity(ship);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: emptySlot ? trilingual(
          `\u5DF2\u62DB\u52DF\u540D\u5C07\u526F\u5B98\u3010${officer.name["zh-TW"]}\u30FB${officer.title["zh-TW"]}\u3011\u4E26\u4EFB\u547D\u81F3${OFFICER_SLOT_LABELS[emptySlot]["zh-TW"]}\uFF08${officer.perkLabel["zh-TW"]}\uFF09`,
          `\u5DF2\u62DB\u52DF\u540D\u5C06\u526F\u5B98\u3010${officer.name["zh-CN"]}\u30FB${officer.title["zh-CN"]}\u3011\u5E76\u4EFB\u547D\u81F3${OFFICER_SLOT_LABELS[emptySlot]["zh-CN"]}\uFF08${officer.perkLabel["zh-CN"]}\uFF09`,
          `Recruited & assigned Naval Officer ${officer.name.en} to ${OFFICER_SLOT_LABELS[emptySlot].en} (${officer.perkLabel.en})`
        ) : trilingual(
          `\u5DF2\u62DB\u52DF\u540D\u5C07\u526F\u5B98\u3010${officer.name["zh-TW"]}\u30FB${officer.title["zh-TW"]}\u3011\u5165\u5E33\u5019\u547D\uFF08\u4E09\u5E2D\u5DF2\u6EFF\uFF0C\u53EF\u65BC\u540D\u5C07\u9304\u8ABF\u5EA6\uFF09`,
          `\u5DF2\u62DB\u52DF\u540D\u5C06\u526F\u5B98\u3010${officer.name["zh-CN"]}\u30FB${officer.title["zh-CN"]}\u3011\u5165\u5E10\u5019\u547D\uFF08\u4E09\u5E2D\u5DF2\u6EE1\uFF0C\u53EF\u4E8E\u540D\u5C06\u5F55\u8C03\u5EA6\uFF09`,
          `Recruited Naval Officer ${officer.name.en} (${officer.title.en}) to reserve roster (bridge full)`
        )
      };
    }
    case "assign_officer": {
      if (!port2) return { ok: false, error: "Must be docked at a port to assign an officer." };
      const slot = payload.officerSlot && OFFICER_SLOTS.includes(payload.officerSlot) ? payload.officerSlot : "navigator";
      const slotLabel = OFFICER_SLOT_LABELS[slot];
      if (payload.officerId === null) {
        ship.officerDeck[slot] = null;
        ship.activeOfficerId = syncActiveOfficerId(ship.officerDeck);
        ship.cargoCap = getShipCargoCapacity(ship);
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            `\u5DF2\u89E3\u9664${slotLabel["zh-TW"]}\u526F\u5B98\u4EFB\u547D`,
            `\u5DF2\u89E3\u9664${slotLabel["zh-CN"]}\u526F\u5B98\u4EFB\u547D`,
            `Cleared ${slotLabel.en} officer assignment`
          )
        };
      }
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : void 0;
      if (!officerId || !officer) return { ok: false, error: "Unknown naval officer." };
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: "You have not recruited this naval officer yet." };
      }
      for (const s of OFFICER_SLOTS) {
        if (ship.officerDeck[s] === officer.id) {
          ship.officerDeck[s] = null;
        }
      }
      ship.officerDeck[slot] = officer.id;
      ship.activeOfficerId = syncActiveOfficerId(ship.officerDeck);
      ship.cargoCap = getShipCargoCapacity(ship);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u4EFB\u547D\u3010${officer.name["zh-TW"]}\u30FB${officer.title["zh-TW"]}\u3011\u5165\u4E3B${slotLabel["zh-TW"]}\uFF08${officer.perkLabel["zh-TW"]}\uFF09`,
          `\u5DF2\u4EFB\u547D\u3010${officer.name["zh-CN"]}\u30FB${officer.title["zh-CN"]}\u3011\u5165\u4E3B${slotLabel["zh-CN"]}\uFF08${officer.perkLabel["zh-CN"]}\uFF09`,
          `Assigned ${officer.name.en} (${officer.title.en}) to ${slotLabel.en} (${officer.perkLabel.en})`
        )
      };
    }
    case "promote_officer": {
      if (!port2) return { ok: false, error: "Must be docked at a port to promote an officer." };
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : void 0;
      if (!officerId || !officer) return { ok: false, error: "Unknown naval officer." };
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: "You have not recruited this naval officer yet." };
      }
      const curStars = clampNumber(
        Math.floor(ship.officerStars[officer.id] ?? 1),
        1,
        MAX_OFFICER_STARS
      );
      const cost = getOfficerPromoteCost(officer, curStars);
      if (!cost) {
        return { ok: false, error: "This officer has already reached maximum star rank (\u26053)." };
      }
      if (ship.treasuryGold < cost.silver) {
        return { ok: false, error: `Need ${cost.silver} taels silver.` };
      }
      if (ship.demonCores < cost.cores) {
        return { ok: false, error: `Need ${cost.cores} Demon Core(s).` };
      }
      ship.treasuryGold -= cost.silver;
      ship.demonCores -= cost.cores;
      const nextStars = curStars + 1;
      const prevMaxHp = ship.maxHp;
      ship.officerStars[officer.id] = nextStars;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.crewCap = getShipCrewCap(ship);
      callbacks.onCaptainStateChanged?.(ship);
      const multPct = Math.round(getOfficerStarMultiplier(nextStars) * 100);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u2B50 \u540D\u5C07\u5347\u661F\u6210\u529F\uFF01\u3010${officer.name["zh-TW"]}\u3011\u6649\u5347 \u2605${nextStars}\uFF08\u7279\u6027\u500D\u7387 ${multPct}%\uFF09`,
          `\u2B50 \u540D\u5C06\u5347\u661F\u6210\u529F\uFF01\u3010${officer.name["zh-CN"]}\u3011\u664B\u5347 \u2605${nextStars}\uFF08\u7279\u6027\u500D\u7387 ${multPct}%\uFF09`,
          `\u2B50 Officer Promoted! ${officer.name.en} reached \u2605${nextStars} (${multPct}% perk power)`
        )
      };
    }
    case "gift_officer": {
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : void 0;
      if (!officerId || !officer) {
        return { ok: false, error: "Unknown naval officer." };
      }
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: "You have not recruited this naval officer yet." };
      }
      const cur = clampNumber(Math.floor(ship.officerBonds[officer.id] ?? 0), 0, 100);
      if (cur >= 100) {
        return {
          ok: false,
          error: "Bond with this officer is already maxed!",
          messageI18n: trilingual(
            "\u8207\u8A72\u540D\u5C07\u7F88\u7D46\u5DF2\u9054\u5713\u6EFF\uFF01",
            "\u4E0E\u8BE5\u540D\u5C06\u7F81\u7ECA\u5DF2\u8FBE\u5706\u6EE1\uFF01",
            "Bond with this officer is already maxed!"
          )
        };
      }
      if (ship.treasuryGold < OFFICER_GIFT_COST) {
        return {
          ok: false,
          error: `Need ${OFFICER_GIFT_COST} taels silver.`,
          messageI18n: trilingual(
            `\u9280\u5169\u4E0D\u8DB3\uFF0C\u8D08\u79AE\u4F73\u91C0\u9700 ${OFFICER_GIFT_COST} \u5169\u3002`,
            `\u94F6\u4E24\u4E0D\u8DB3\uFF0C\u8D60\u793C\u4F73\u917F\u9700 ${OFFICER_GIFT_COST} \u4E24\u3002`,
            `Not enough silver \u2014 officer gift costs ${OFFICER_GIFT_COST} taels.`
          )
        };
      }
      ship.treasuryGold -= OFFICER_GIFT_COST;
      const nextBond = Math.min(100, cur + OFFICER_GIFT_BOND_GAIN);
      ship.officerBonds[officer.id] = nextBond;
      ship.cargoCap = getShipCargoCapacity(ship);
      callbacks.onCaptainStateChanged?.(ship);
      const nextTier = getOfficerBondTier(nextBond);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F381} \u8D08\u8207\u540D\u9152\u73CD\u79AE\uFF01\u3010${officer.name["zh-TW"]}\u3011\u7F88\u7D46\u5347\u81F3 ${nextBond}/100\uFF08${nextTier.label["zh-TW"]}\uFF09`,
          `\u{1F381} \u8D60\u4E0E\u540D\u9152\u73CD\u793C\uFF01\u3010${officer.name["zh-CN"]}\u3011\u7F81\u7ECA\u5347\u81F3 ${nextBond}/100\uFF08${nextTier.label["zh-CN"]}\uFF09`,
          `\u{1F381} Fine gift presented! ${officer.name.en}'s bond rose to ${nextBond}/100 (${nextTier.label.en})`
        )
      };
    }
    case "spar_officer": {
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : void 0;
      if (!officerId || !officer) {
        return { ok: false, error: "Unknown naval officer." };
      }
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: "You have not recruited this naval officer yet." };
      }
      const cur = clampNumber(Math.floor(ship.officerBonds[officer.id] ?? 0), 0, 100);
      const martialProfile = getOfficerMartialProfile(officer);
      const captainPower = 52 + Math.min(35, Math.floor(ship.notoriety / 15)) + Math.floor(cur / 8);
      const officerPower = martialProfile.martialPower;
      let duelResult;
      if (captainPower >= officerPower + 2) {
        duelResult = "win";
      } else if (captainPower <= officerPower - 8) {
        duelResult = "loss";
      } else {
        duelResult = "draw";
      }
      const nextBond = Math.min(100, cur + OFFICER_SPAR_BOND_GAIN);
      ship.officerBonds[officer.id] = nextBond;
      const renownGain = duelResult === "win" ? 15 : 5;
      const sectAffinityGain = duelResult === "win" ? 5 : 3;
      ship.notoriety += renownGain;
      adjustSectAffinity(ship, martialProfile.sectStyle, sectAffinityGain);
      ship.cargoCap = getShipCargoCapacity(ship);
      const duelTextI18n = duelResult === "win" ? trilingual(
        `\u2694\uFE0F \u7532\u677F\u5207\u78CB\uFF01\u8239\u9577\uFF08\u6B66\u529B ${captainPower}\uFF09\u7834\u958B\u3010${officer.name["zh-TW"]}\u3011\u7684\u300C${martialProfile.duelArtName["zh-TW"]}\u300D\u52DD\u51FA\u4E00\u7C4C\uFF01\u7F88\u7D46 +${OFFICER_SPAR_BOND_GAIN}\u3001\u540D\u8072 +${renownGain}\u3001\u9580\u6D3E\u89AA\u548C +${sectAffinityGain}\uFF01`,
        `\u2694\uFE0F \u7532\u677F\u5207\u78CB\uFF01\u8239\u957F\uFF08\u6B66\u529B ${captainPower}\uFF09\u7834\u5F00\u3010${officer.name["zh-CN"]}\u3011\u7684\u300C${martialProfile.duelArtName["zh-CN"]}\u300D\u80DC\u51FA\u4E00\u7B79\uFF01\u7F81\u7ECA +${OFFICER_SPAR_BOND_GAIN}\u3001\u540D\u58F0 +${renownGain}\u3001\u95E8\u6D3E\u4EB2\u548C +${sectAffinityGain}\uFF01`,
        `\u2694\uFE0F Deck Spar! Captain (${captainPower}) bested ${officer.name.en}'s ${martialProfile.duelArtName.en}! Bond +${OFFICER_SPAR_BOND_GAIN}, Renown +${renownGain}, Sect Affinity +${sectAffinityGain}!`
      ) : duelResult === "draw" ? trilingual(
        `\u2694\uFE0F \u7532\u677F\u5207\u78CB\uFF01\u8239\u9577\uFF08\u6B66\u529B ${captainPower}\uFF09\u8207\u3010${officer.name["zh-TW"]}\u3011\u7684\u300C${martialProfile.duelArtName["zh-TW"]}\u300D\u65D7\u9F13\u76F8\u7576\uFF0C\u60FA\u60FA\u76F8\u60DC\uFF01\u7F88\u7D46 +${OFFICER_SPAR_BOND_GAIN}\u3001\u540D\u8072 +${renownGain}\u3001\u9580\u6D3E\u89AA\u548C +${sectAffinityGain}\uFF01`,
        `\u2694\uFE0F \u7532\u677F\u5207\u78CB\uFF01\u8239\u957F\uFF08\u6B66\u529B ${captainPower}\uFF09\u4E0E\u3010${officer.name["zh-CN"]}\u3011\u7684\u300C${martialProfile.duelArtName["zh-CN"]}\u300D\u65D7\u9F13\u76F8\u5F53\uFF0C\u60FA\u60FA\u76F8\u60DC\uFF01\u7F81\u7ECA +${OFFICER_SPAR_BOND_GAIN}\u3001\u540D\u58F0 +${renownGain}\u3001\u95E8\u6D3E\u4EB2\u548C +${sectAffinityGain}\uFF01`,
        `\u2694\uFE0F Deck Spar! Captain (${captainPower}) fought ${officer.name.en}'s ${martialProfile.duelArtName.en} to a spirited draw! Bond +${OFFICER_SPAR_BOND_GAIN}, Renown +${renownGain}, Sect Affinity +${sectAffinityGain}!`
      ) : trilingual(
        `\u2694\uFE0F \u7532\u677F\u5207\u78CB\uFF01\u3010${officer.name["zh-TW"]}\u3011\uFF08\u6B66\u529B ${officerPower}\uFF09\u4EE5\u300C${martialProfile.duelArtName["zh-TW"]}\u300D\u9EDE\u5230\u70BA\u6B62\uFF0C\u8239\u9577\u7372\u76CA\u532A\u6DFA\uFF01\u7F88\u7D46 +${OFFICER_SPAR_BOND_GAIN}\u3001\u540D\u8072 +${renownGain}\u3001\u9580\u6D3E\u89AA\u548C +${sectAffinityGain}\uFF01`,
        `\u2694\uFE0F \u7532\u677F\u5207\u78CB\uFF01\u3010${officer.name["zh-CN"]}\u3011\uFF08\u6B66\u529B ${officerPower}\uFF09\u4EE5\u300C${martialProfile.duelArtName["zh-CN"]}\u300D\u70B9\u5230\u4E3A\u6B62\uFF0C\u8239\u957F\u83B7\u76CA\u532A\u6D45\uFF01\u7F81\u7ECA +${OFFICER_SPAR_BOND_GAIN}\u3001\u540D\u58F0 +${renownGain}\u3001\u95E8\u6D3E\u4EB2\u548C +${sectAffinityGain}\uFF01`,
        `\u2694\uFE0F Deck Spar! ${officer.name.en} (${officerPower}) showcased ${martialProfile.duelArtName.en} with masterly restraint \u2014 valuable lesson! Bond +${OFFICER_SPAR_BOND_GAIN}, Renown +${renownGain}, Sect Affinity +${sectAffinityGain}!`
      );
      const sparEvent = {
        type: "officer_spar",
        x: ship.x,
        y: 3.5,
        z: ship.z,
        shipId: ship.id,
        officerId: officer.id,
        duelResult,
        sectStyle: martialProfile.sectStyle,
        duelText: duelTextI18n.en,
        duelTextI18n,
        text: duelTextI18n.en,
        textI18n: duelTextI18n,
        duelChampName: officer.name,
        duelChampIcon: officer.icon,
        duelChampMartial: captainPower,
        duelEnemyName: officer.name.en,
        duelEnemyMartial: officerPower,
        duelArtName: martialProfile.duelArtName
      };
      world2.pendingEvents.push(sparEvent);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: duelTextI18n,
        event: sparEvent
      };
    }
    case "buy_figurehead": {
      if (!port2) return { ok: false, error: "Must be docked at a port to forge a figurehead." };
      const figureheadId = payload.figureheadId;
      const fh = figureheadId ? FIGUREHEAD_DEFS[figureheadId] : void 0;
      if (!figureheadId || !fh) return { ok: false, error: "Unknown legendary figurehead." };
      if (ship.ownedFigureheads.includes(fh.id)) {
        return { ok: false, error: "You already own this figurehead." };
      }
      if (ship.treasuryGold < fh.costSilver) {
        return { ok: false, error: `Need ${fh.costSilver} taels silver.` };
      }
      if (ship.demonCores < fh.costCores) {
        return { ok: false, error: `Need ${fh.costCores} Demon Core(s).` };
      }
      ship.treasuryGold -= fh.costSilver;
      ship.demonCores -= fh.costCores;
      ship.ownedFigureheads.push(fh.id);
      const prevMaxHp = ship.maxHp;
      ship.activeFigureheadId = fh.id;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u935B\u9020\u4E26\u5B89\u88DD\u50B3\u5947\u8239\u9996\u50CF\u3010${fh.name["zh-TW"]}\u3011\uFF08${fh.perkLabel["zh-TW"]}\uFF09`,
          `\u5DF2\u953B\u9020\u5E76\u5B89\u88C5\u4F20\u5947\u8239\u9996\u50CF\u3010${fh.name["zh-CN"]}\u3011\uFF08${fh.perkLabel["zh-CN"]}\uFF09`,
          `Forged & mounted Legendary Figurehead: ${fh.name.en} (${fh.perkLabel.en})`
        )
      };
    }
    case "equip_figurehead": {
      if (!port2) return { ok: false, error: "Must be docked at a port to equip a figurehead." };
      if (payload.figureheadId === null) {
        ship.activeFigureheadId = null;
        ship.maxHp = maxHpForShip(
          ship.shipClass,
          ship.hullUpgrade,
          null,
          ship.shipCabins,
          ship.cabinOfficers,
          ship.officerStars,
          ship.escorts,
          ship.marqueKingdom
        );
        ship.hp = Math.min(ship.hp, ship.maxHp);
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            "\u5DF2\u5378\u4E0B\u7576\u524D\u50B3\u5947\u8239\u9996\u50CF",
            "\u5DF2\u5378\u4E0B\u5F53\u524D\u4F20\u5947\u8239\u9996\u50CF",
            "Unequipped active ship figurehead"
          )
        };
      }
      const figureheadId = payload.figureheadId;
      const fh = figureheadId ? FIGUREHEAD_DEFS[figureheadId] : void 0;
      if (!figureheadId || !fh) return { ok: false, error: "Unknown legendary figurehead." };
      if (!ship.ownedFigureheads.includes(fh.id)) {
        return { ok: false, error: "You have not forged this figurehead yet." };
      }
      ship.activeFigureheadId = fh.id;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      ship.hp = Math.min(ship.hp, ship.maxHp);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u5B89\u88DD\u50B3\u5947\u8239\u9996\u50CF\u3010${fh.name["zh-TW"]}\u3011\uFF08${fh.perkLabel["zh-TW"]}\uFF09`,
          `\u5DF2\u5B89\u88C5\u4F20\u5947\u8239\u9996\u50CF\u3010${fh.name["zh-CN"]}\u3011\uFF08${fh.perkLabel["zh-CN"]}\uFF09`,
          `Mounted Legendary Figurehead: ${fh.name.en} (${fh.perkLabel.en})`
        )
      };
    }
    case "install_cabin": {
      if (!port2) return { ok: false, error: "Must be docked at a port to refit ship cabins." };
      const cabinId = payload.cabinId;
      const cabin = cabinId ? CABIN_DEFS[cabinId] : void 0;
      if (!cabinId || !cabin) return { ok: false, error: "Unknown ship cabin module." };
      const maxSlots = SHIP_CLASSES[ship.shipClass].cabinSlots;
      const requestedIdx = payload.cabinSlotIndex !== void 0 ? Math.floor(payload.cabinSlotIndex) : ship.shipCabins.length;
      if (!Number.isFinite(requestedIdx) || requestedIdx < 0 || requestedIdx >= maxSlots) {
        return {
          ok: false,
          error: `Cabin slot out of range (max ${maxSlots} slots on this vessel).`
        };
      }
      if (ship.treasuryGold < cabin.cost) {
        return { ok: false, error: `Need ${cabin.cost} taels silver.` };
      }
      const targetIdx = Math.min(requestedIdx, ship.shipCabins.length);
      ship.treasuryGold -= cabin.cost;
      const prevMaxHp = ship.maxHp;
      ship.shipCabins[targetIdx] = cabin.id;
      while (ship.cabinOfficers.length < ship.shipCabins.length) {
        ship.cabinOfficers.push(null);
      }
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length > ship.crewCap) {
        ship.crew = ship.crew.slice(0, ship.crewCap);
      }
      ship.maxSupplies = getShipMaxSupplies(ship);
      ship.supplies = Math.min(ship.maxSupplies, ship.supplies);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F527} \u5DF2\u6539\u88DD\u7B2C ${targetIdx + 1} \u865F\u8239\u8259\u70BA\u3010${cabin.name["zh-TW"]}\u3011\uFF08${cabin.perkLabel["zh-TW"]}\uFF0C\u82B1\u8CBB ${cabin.cost} \u5169\uFF09`,
          `\u{1F527} \u5DF2\u6539\u88C5\u7B2C ${targetIdx + 1} \u53F7\u8239\u8231\u4E3A\u3010${cabin.name["zh-CN"]}\u3011\uFF08${cabin.perkLabel["zh-CN"]}\uFF0C\u82B1\u8D39 ${cabin.cost} \u4E24\uFF09`,
          `\u{1F527} Refitted Cabin #${targetIdx + 1} to ${cabin.name.en} (${cabin.perkLabel.en}, ${cabin.cost} taels)`
        )
      };
    }
    case "assign_cabin_officer": {
      if (!port2) return { ok: false, error: "Must be docked at a port to assign cabin officers." };
      const slotIdx = Math.floor(payload.cabinSlotIndex ?? 0);
      if (!Number.isFinite(slotIdx) || slotIdx < 0 || slotIdx >= ship.shipCabins.length || !ship.shipCabins[slotIdx]) {
        return { ok: false, error: "No installed cabin in this slot." };
      }
      while (ship.cabinOfficers.length < ship.shipCabins.length) {
        ship.cabinOfficers.push(null);
      }
      const cabin = CABIN_DEFS[ship.shipCabins[slotIdx]];
      const prevMaxHp = ship.maxHp;
      if (payload.officerId === null || payload.officerId === void 0) {
        ship.cabinOfficers[slotIdx] = null;
        ship.maxHp = maxHpForShip(
          ship.shipClass,
          ship.hullUpgrade,
          ship.activeFigureheadId,
          ship.shipCabins,
          ship.cabinOfficers,
          ship.officerStars,
          ship.escorts,
          ship.marqueKingdom
        );
        ship.hp = Math.min(ship.maxHp, ship.hp);
        ship.cargoCap = getShipCargoCapacity(ship);
        ship.crewCap = getShipCrewCap(ship);
        if (ship.crew.length > ship.crewCap) {
          ship.crew = ship.crew.slice(0, ship.crewCap);
        }
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            `\u5DF2\u64A4\u56DE\u7B2C ${slotIdx + 1} \u865F\u8239\u8259\u3010${cabin.name["zh-TW"]}\u3011\u7684\u99D0\u8259\u526F\u5B98`,
            `\u5DF2\u64A4\u56DE\u7B2C ${slotIdx + 1} \u53F7\u8239\u8231\u3010${cabin.name["zh-CN"]}\u3011\u7684\u9A7B\u8231\u526F\u5B98`,
            `Unassigned officer from Cabin #${slotIdx + 1} (${cabin.name.en})`
          )
        };
      }
      const officerId = payload.officerId;
      const officer = OFFICER_DEFS[officerId];
      if (!officer || !ship.recruitedOfficers.includes(officerId)) {
        return { ok: false, error: "You have not recruited this naval officer yet." };
      }
      for (let i = 0; i < ship.cabinOfficers.length; i++) {
        if (ship.cabinOfficers[i] === officerId) {
          ship.cabinOfficers[i] = null;
        }
      }
      ship.cabinOfficers[slotIdx] = officerId;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length > ship.crewCap) {
        ship.crew = ship.crew.slice(0, ship.crewCap);
      }
      const stars = clampNumber(
        Math.floor(ship.officerStars[officerId] ?? 1),
        1,
        MAX_OFFICER_STARS
      );
      const synergyPct = Math.round((0.5 + (stars - 1) * 0.15) * 100);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F6A2} \u5DF2\u6307\u6D3E\u3010${officer.name["zh-TW"]}\u3011\u99D0\u5B88\u7B2C ${slotIdx + 1} \u865F\u8259\u3010${cabin.name["zh-TW"]}\u3011\uFF08\u8259\u623F\u6548\u80FD +${synergyPct}%\uFF09`,
          `\u{1F6A2} \u5DF2\u6307\u6D3E\u3010${officer.name["zh-CN"]}\u3011\u9A7B\u5B88\u7B2C ${slotIdx + 1} \u53F7\u8231\u3010${cabin.name["zh-CN"]}\u3011\uFF08\u8231\u623F\u6548\u80FD +${synergyPct}%\uFF09`,
          `\u{1F6A2} Stationed ${officer.name.en} in Cabin #${slotIdx + 1} (${cabin.name.en}, +${synergyPct}% room synergy)`
        )
      };
    }
    case "buy_escort": {
      if (!port2) return { ok: false, error: "Must be docked at a port with a shipyard." };
      if (!portHasShipyard(port2.id)) {
        return { ok: false, error: "This port does not have a shipyard." };
      }
      const escortKind = payload.escortKind;
      const def = escortKind && Object.prototype.hasOwnProperty.call(ESCORT_DEFS, escortKind) ? ESCORT_DEFS[escortKind] : void 0;
      if (!escortKind || !def) return { ok: false, error: "Invalid escort vessel type." };
      if (ship.escorts.length >= MAX_ESCORTS) {
        return { ok: false, error: `Escort fleet is full (max ${MAX_ESCORTS}).` };
      }
      if (ship.treasuryGold < def.cost) {
        return { ok: false, error: `Need ${def.cost} taels silver.` };
      }
      ship.treasuryGold -= def.cost;
      const prevMaxHp = ship.maxHp;
      ship.escorts.push(escortKind);
      ship.escortCooldowns.push(0);
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      }
      const msg = trilingual(
        `\u5DF2\u7DE8\u5165\u8B77\u822A\u8266\u3010${def.name["zh-TW"]}\u3011\uFF08\u8259\u5BB9 +${def.cargoBonus}\uFF0C\u82B1\u8CBB ${def.cost} \u5169\uFF09`,
        `\u5DF2\u7F16\u5165\u62A4\u822A\u8230\u3010${def.name["zh-CN"]}\u3011\uFF08\u8231\u5BB9 +${def.cargoBonus}\uFF0C\u82B1\u8D39 ${def.cost} \u4E24\uFF09`,
        `Commissioned ${def.name.en} (+${def.cargoBonus} hold, ${def.cost} taels)`
      );
      const event = {
        type: "upgrade",
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: def.cost,
        text: msg.en,
        textI18n: msg
      };
      world2.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }
    case "dismiss_escort": {
      if (!port2) return { ok: false, error: "Must be docked at a port to dismiss an escort." };
      if (ship.escorts.length === 0) {
        return { ok: false, error: "No escort vessels in your fleet." };
      }
      const idx = payload.escortIndex !== void 0 ? Math.floor(payload.escortIndex) : ship.escorts.length - 1;
      if (!Number.isFinite(idx) || idx < 0 || idx >= ship.escorts.length) {
        return { ok: false, error: "Invalid escort index." };
      }
      const removedKind = ship.escorts[idx];
      const def = ESCORT_DEFS[removedKind];
      ship.escorts.splice(idx, 1);
      ship.escortCooldowns.splice(idx, 1);
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      ship.hp = Math.min(ship.hp, ship.maxHp);
      const refund = Math.floor(def.cost * 0.4);
      ship.treasuryGold += refund;
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u89E3\u7DE8\u8B77\u822A\u8266\u3010${def.name["zh-TW"]}\u3011\uFF0C\u9000\u56DE\u6298\u50F9\u9280 ${refund} \u5169`,
          `\u5DF2\u89E3\u7F16\u62A4\u822A\u8230\u3010${def.name["zh-CN"]}\u3011\uFF0C\u9000\u56DE\u6298\u4EF7\u94F6 ${refund} \u4E24`,
          `Dismissed ${def.name.en}, refunded ${refund} taels`
        )
      };
    }
    case "interact_npc": {
      if (!port2) return { ok: false, error: "Must be docked at a port to visit NPCs." };
      const building = port2.buildings.find((b) => b.id === payload.buildingId);
      const choice = building?.choices.find((c) => c.id === payload.choiceId);
      if (!building || !choice) {
        return { ok: false, error: "Building or interaction choice not found." };
      }
      const visitKey = `${port2.id}:${building.id}:${choice.id}`;
      switch (choice.effect) {
        case "learn_skill": {
          const skillId = choice.skillId;
          const skill = skillId ? SECT_SKILLS[skillId] : void 0;
          if (!skillId || !skill) {
            return { ok: false, error: "Missing sect skill definition." };
          }
          if (ship.learnedSkills.includes(skillId)) {
            return {
              ok: true,
              messageI18n: trilingual(
                `\u5DF2\u7CBE\u901A${skill.name["zh-TW"]}\uFF0C\u7121\u9700\u91CD\u8907\u7E73\u7D0D\u9280\u5169\u3002`,
                `\u5DF2\u7CBE\u901A${skill.name["zh-CN"]}\uFF0C\u65E0\u9700\u91CD\u590D\u7F34\u7EB3\u94F6\u4E24\u3002`,
                `Already mastered ${skill.name.en} \u2014 no repeat fee charged.`
              )
            };
          }
          const cost = choice.costGold ?? 0;
          if (ship.treasuryGold < cost) {
            return { ok: false, error: `Need ${cost} taels silver.` };
          }
          ship.treasuryGold -= cost;
          ship.learnedSkills.push(skillId);
          if (!skill.passive) {
            ship.sectSkill = skillId;
          }
          ship.notoriety += choice.rewardRenown ?? 10;
          adjustSectAffinity(ship, skillId, 15);
          const event = {
            type: "sect_skill",
            x: ship.x,
            y: 4,
            z: ship.z,
            shipId: ship.id,
            skillId,
            text: skill.name.en,
            textI18n: skill.name
          };
          world2.pendingEvents.push(event);
          return { ok: true, messageI18n: choice.resultText, event };
        }
        case "heal_blessing": {
          const cost = choice.costGold ?? 0;
          if (ship.treasuryGold < cost) {
            return { ok: false, error: `Need ${cost} taels silver.` };
          }
          ship.treasuryGold -= cost;
          ship.hp = ship.maxHp;
          ship.windBuffTimer = Math.max(ship.windBuffTimer, 15);
          ship.notoriety += choice.rewardRenown ?? 0;
          return { ok: true, messageI18n: choice.resultText };
        }
        case "exchange_core": {
          if (ship.demonCores > 0) {
            ship.demonCores -= 1;
          } else if ((ship.cargoItems["demon_core_good"] ?? 0) > 0) {
            const rem = ship.cargoItems["demon_core_good"] - 1;
            if (rem <= 0) delete ship.cargoItems["demon_core_good"];
            else ship.cargoItems["demon_core_good"] = rem;
          } else {
            return {
              ok: false,
              error: "\u9700\u8981\u5BD2\u5317\u5996\u6838\uFF08\u64CA\u6C89\u5317\u6E9F\u5996\u8266\u6216\u63A1\u8CFC\u5BD2\u5317\u5996\u6838\uFF09 / Requires a Northern Demon Core."
            };
          }
          ship.treasuryGold += choice.rewardGold ?? 220;
          ship.notoriety += choice.rewardRenown ?? 35;
          return { ok: true, messageI18n: choice.resultText };
        }
        case "intel_gold": {
          if (!ship.visitedEvents.includes(visitKey)) {
            ship.visitedEvents.push(visitKey);
            ship.treasuryGold += choice.rewardGold ?? 0;
            ship.notoriety += choice.rewardRenown ?? 0;
          }
          return { ok: true, messageI18n: choice.resultText };
        }
        case "lore": {
          if (!ship.visitedEvents.includes(visitKey)) {
            ship.visitedEvents.push(visitKey);
            ship.notoriety += choice.rewardRenown ?? 0;
          }
          return { ok: true, messageI18n: choice.resultText };
        }
        case "wager": {
          const cost = choice.costGold ?? 0;
          if (ship.treasuryGold < cost) {
            return { ok: false, error: `Need ${cost} taels silver to wager.` };
          }
          ship.treasuryGold -= cost;
          if (Math.random() < 0.62) {
            ship.treasuryGold += choice.rewardGold ?? 0;
            ship.notoriety += choice.rewardRenown ?? 0;
            return { ok: true, messageI18n: choice.resultText };
          }
          return {
            ok: true,
            messageI18n: trilingual(
              `\u9019\u56DE\u98A8\u5411\u6B20\u4F73\uFF0C\u8F38\u4E86 ${cost} \u5169\u8CED\u6CE8\uFF01\u838A\u5BB6\u7B11\u7D0D\u788E\u9280\uFF1A\u300C\u4E0B\u500B\u6F6E\u982D\u518D\u4F86\u7FFB\u672C\uFF01\u300D`,
              `\u8FD9\u56DE\u98CE\u5411\u6B20\u4F73\uFF0C\u8F93\u4E86 ${cost} \u4E24\u8D4C\u6CE8\uFF01\u5E84\u5BB6\u7B11\u7EB3\u788E\u94F6\uFF1A\u300C\u4E0B\u4E2A\u6F6E\u5934\u518D\u6765\u7FFB\u672C\uFF01\u300D`,
              `Rough luck\u2014you lost ${cost} taels! The house grins: "Try again on the next tide!"`
            )
          };
        }
        default:
          return { ok: false, error: "Unsupported NPC choice effect." };
      }
    }
    case "equip_skill": {
      const skillId = payload.skillId;
      const skill = skillId ? SECT_SKILLS[skillId] : void 0;
      if (!skillId || !skill) return { ok: false, error: "Unknown sect skill." };
      if (!ship.learnedSkills.includes(skillId)) {
        return { ok: false, error: "You have not learned this sect skill yet." };
      }
      if (skill.passive) {
        return { ok: false, error: "Passive sect skills are always active and cannot be equipped." };
      }
      ship.sectSkill = skillId;
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u88DD\u5099\u7D55\u5B78${skill.name["zh-TW"]}`,
          `\u5DF2\u88C5\u5907\u7EDD\u5B66${skill.name["zh-CN"]}`,
          `Equipped ${skill.name.en}`
        )
      };
    }
    case "accept_quest": {
      const questId = payload.questId;
      const quest = questId ? QUEST_BY_ID[questId] : void 0;
      if (!questId || !quest) return { ok: false, error: "Unknown maritime commission." };
      ship.activeQuestId = quest.id;
      if (quest.kind === "discovery" && quest.targetPortId && ship.discoveries.includes(quest.targetPortId)) {
        ship.questProgress = 1;
      } else {
        ship.questProgress = 0;
      }
      return {
        ok: true,
        messageI18n: trilingual(
          `\u5DF2\u63A5\u4E0B\u59D4\u8A17\u3010${quest.title["zh-TW"]}\u3011`,
          `\u5DF2\u63A5\u4E0B\u59D4\u6258\u3010${quest.title["zh-CN"]}\u3011`,
          `Accepted commission: ${quest.title.en}`
        )
      };
    }
    case "claim_quest": {
      const activeId = payload.questId ?? ship.activeQuestId;
      if (!ship.activeQuestId || ship.activeQuestId !== activeId) {
        return { ok: false, error: "No matching active commission." };
      }
      const quest = QUEST_BY_ID[ship.activeQuestId];
      if (!quest) return { ok: false, error: "Commission definition missing." };
      const target = quest.kind === "trade" ? quest.goodQty ?? 1 : quest.kind === "bounty" ? quest.targetCount ?? 1 : 1;
      if (ship.questProgress < target) {
        return { ok: false, error: "Commission objectives are not yet complete." };
      }
      ship.treasuryGold += quest.rewardGold;
      ship.notoriety += quest.rewardRenown;
      const repKingdom = port2?.kingdom ?? PORT_BY_ID[quest.originPortId]?.kingdom ?? "republic";
      ship.kingdomRep[repKingdom] = (ship.kingdomRep[repKingdom] ?? 0) + 12;
      const questPortId = port2?.id ?? quest.originPortId;
      if (questPortId && PORT_BY_ID[questPortId]) {
        adjustPortAffinity(ship, questPortId, 12);
      }
      adjustKingdomAffinity(ship, repKingdom, 8);
      if (!ship.completedQuests.includes(quest.id)) {
        ship.completedQuests.push(quest.id);
      }
      ship.activeQuestId = null;
      ship.questProgress = 0;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u59D4\u8A17\u3010${quest.title["zh-TW"]}\u3011\u5B8C\u6210\uFF01\u7372\u8CDE\u9280 ${quest.rewardGold} \u5169\u3001\u8072\u671B +${quest.rewardRenown}`,
          `\u59D4\u6258\u3010${quest.title["zh-CN"]}\u3011\u5B8C\u6210\uFF01\u83B7\u8D4F\u94F6 ${quest.rewardGold} \u4E24\u3001\u58F0\u671B +${quest.rewardRenown}`,
          `Completed ${quest.title.en}! Earned ${quest.rewardGold} taels & +${quest.rewardRenown} Renown`
        )
      };
    }
    case "advance_story": {
      const storyId = payload.storyId;
      const chain = storyId ? STORY_CHAIN_BY_ID[storyId] : void 0;
      if (!storyId || !chain) {
        return { ok: false, error: "Unknown story chain." };
      }
      const stage = ship.storyProgress[storyId] ?? 0;
      if (stage >= chain.chapters.length) {
        return { ok: false, error: "Story chain already completed." };
      }
      const chapter = chain.chapters[stage];
      const targetPort = PORT_BY_ID[chapter.targetPortId];
      const atTargetPort = ship.dockedPortId === chapter.targetPortId || port2?.id === chapter.targetPortId || (targetPort ? Math.hypot(ship.x - targetPort.x, ship.z - targetPort.z) <= targetPort.harborRadius : false);
      if (!atTargetPort) {
        const portLabel = targetPort ? targetPort.name.en : chapter.targetPortId;
        return { ok: false, error: `Must be at ${portLabel} to advance this chapter.` };
      }
      ship.storyProgress[storyId] = stage + 1;
      ship.treasuryGold += chapter.rewardGold;
      ship.kingdomRep[chain.kingdom] = (ship.kingdomRep[chain.kingdom] ?? 0) + chapter.rewardRep;
      ship.notoriety += chapter.rewardNotoriety;
      if (chapter.rewardDemonCores && chapter.rewardDemonCores > 0) {
        ship.demonCores += chapter.rewardDemonCores;
      }
      const coreSuffixTW = chapter.rewardDemonCores ? `\u3001\u5996\u6838 \xD7${chapter.rewardDemonCores}` : "";
      const coreSuffixCN = chapter.rewardDemonCores ? `\u3001\u5996\u6838 \xD7${chapter.rewardDemonCores}` : "";
      const coreSuffixEN = chapter.rewardDemonCores ? `, +${chapter.rewardDemonCores} Demon Cores` : "";
      const msg = trilingual(
        `${chain.title["zh-TW"]}\u30FB${chapter.title["zh-TW"]}\u5B8C\u6210\uFF01\u7372\u5F97 ${chapter.rewardGold} \u5169\u3001\u52E2\u529B\u8072\u671B +${chapter.rewardRep}\u3001\u540D\u8072 +${chapter.rewardNotoriety}${coreSuffixTW}`,
        `${chain.title["zh-CN"]}\u30FB${chapter.title["zh-CN"]}\u5B8C\u6210\uFF01\u83B7\u5F97 ${chapter.rewardGold} \u4E24\u3001\u52BF\u529B\u58F0\u671B +${chapter.rewardRep}\u3001\u540D\u58F0 +${chapter.rewardNotoriety}${coreSuffixCN}`,
        `${chain.title.en} \u2014 ${chapter.title.en} complete! +${chapter.rewardGold} taels, +${chapter.rewardRep} Rep, +${chapter.rewardNotoriety} Renown${coreSuffixEN}`
      );
      const event = {
        type: "discovery",
        x: ship.x,
        y: 5,
        z: ship.z,
        shipId: ship.id,
        portId: chapter.targetPortId,
        amount: chapter.rewardGold,
        text: msg.en,
        textI18n: msg
      };
      world2.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }
    case "hear_rumor": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to hear tavern rumors." };
      }
      const rumors = PORT_RUMORS[port2.id];
      if (!rumors || rumors.length === 0) {
        return { ok: false, error: "No tavern rumors available at this port." };
      }
      const rumor = rumors[world2.tick % rumors.length];
      const rumorKey = `rumor:${port2.id}`;
      if (!ship.visitedEvents.includes(rumorKey)) {
        ship.visitedEvents.push(rumorKey);
        ship.notoriety += 5;
        ship.kingdomRep[port2.kingdom] = (ship.kingdomRep[port2.kingdom] ?? 0) + 3;
      }
      return { ok: true, messageI18n: rumor };
    }
    case "treat_crew": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to treat the crew." };
      }
      if (ship.treasuryGold < TAVERN_FEAST_COST) {
        return { ok: false, error: "Not enough silver to treat the crew." };
      }
      ship.treasuryGold -= TAVERN_FEAST_COST;
      ship.hp = Math.min(ship.maxHp, ship.hp + TAVERN_FEAST_HEAL_HP);
      ship.supplies = Math.min(ship.maxSupplies, ship.supplies + 25);
      ship.crewFeastTimer = TAVERN_FEAST_DURATION_SEC;
      adjustPortAffinity(ship, port2.id, 5);
      return {
        ok: true,
        messageI18n: trilingual(
          "\u{1F37B} \u5168\u8266\u6C34\u624B\u8C6A\u98F2\u6B61\u547C\uFF01\u58EB\u6C23\u5982\u8679\uFF08\u822A\u901F +12%\u3001\u88DD\u586B +15%\u3001\u6436\u4FEE +20%\uFF0C\u6301\u7E8C 3 \u5206\u9418\uFF09",
          "\u{1F37B} \u5168\u8230\u6C34\u624B\u8C6A\u996E\u6B22\u547C\uFF01\u58EB\u6C14\u5982\u8679\uFF08\u822A\u901F +12%\u3001\u88C5\u586B +15%\u3001\u62A2\u4FEE +20%\uFF0C\u6301\u7EED 3 \u5206\u949F\uFF09",
          "\u{1F37B} The crew feasts and cheers! High Morale (+12% Speed, +15% Reload, +20% Brace Heal for 3 min)"
        )
      };
    }
    case "invest_port": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to invest." };
      }
      const curLv = ship.portInvestments[port2.id] ?? 0;
      if (curLv >= MAX_PORT_INVEST_LEVEL) {
        return { ok: false, error: "Port is already at maximum prosperity." };
      }
      const cost = getNextPortInvestCost(curLv);
      if (cost === null) {
        return { ok: false, error: "Port is already at maximum prosperity." };
      }
      if (ship.treasuryGold < cost) {
        return { ok: false, error: "Not enough silver to invest in this port." };
      }
      ship.treasuryGold -= cost;
      const nextLv = curLv + 1;
      ship.portInvestments[port2.id] = nextLv;
      if (port2.kingdom === "republic" || port2.kingdom === "shuntian" || port2.kingdom === "moonrise" || port2.kingdom === "changfeng") {
        ship.kingdomRep[port2.kingdom] = (ship.kingdomRep[port2.kingdom] ?? 0) + PORT_INVEST_REP_REWARD;
      }
      adjustPortAffinity(ship, port2.id, 14);
      adjustKingdomAffinity(ship, port2.kingdom, 8);
      ship.notoriety += PORT_INVEST_NOTORIETY_REWARD;
      callbacks.onCaptainStateChanged?.(ship);
      const messageI18n = nextLv >= MAX_PORT_INVEST_LEVEL ? trilingual(
        `\u{1F451} \u6E2F\u57E0\u5546\u4E3B\u52A0\u5195\uFF01\u65BC\u3010${port2.name["zh-TW"]}\u3011\u6295\u8CC7\u9054\u6EFF\u7D1A Lv.${nextLv}\uFF08\u82B1\u8CBB ${cost} \u5169\uFF09\uFF01\u4EAB\u8CB7\u8CA8 -20%\u3001\u8CE3\u8CA8 +15%\u3001\u514D\u8CBB\u8239\u9AD4\u4FEE\u7E55\u8207\u6BCF\u5206\u9418\u5546\u6703\u5206\u7D05\uFF01`,
        `\u{1F451} \u6E2F\u57E0\u5546\u4E3B\u52A0\u5195\uFF01\u4E8E\u3010${port2.name["zh-CN"]}\u3011\u6295\u8D44\u8FBE\u6EE1\u7EA7 Lv.${nextLv}\uFF08\u82B1\u8D39 ${cost} \u4E24\uFF09\uFF01\u4EAB\u4E70\u8D27 -20%\u3001\u5356\u8D27 +15%\u3001\u514D\u8D39\u8239\u4F53\u4FEE\u7F2E\u4E0E\u6BCF\u5206\u949F\u5546\u4F1A\u5206\u7EA2\uFF01`,
        `\u{1F451} Port Patron Crowned! ${port2.name.en} reached max Investment Lv.${nextLv} (${cost} taels)! Enjoy -20% buy, +15% sell, FREE hull repairs & periodic guild dividends!`
      ) : trilingual(
        `\u{1F3DB}\uFE0F \u5DF2\u6295\u8CC7\u3010${port2.name["zh-TW"]}\u3011\u5347\u81F3\u5546\u6703 Lv.${nextLv}\uFF08\u82B1\u8CBB ${cost} \u5169\uFF0C\u8072\u671B +${PORT_INVEST_NOTORIETY_REWARD}\uFF09\uFF01\u8CB7\u8CA8\u6298\u6263 -${nextLv * 4}%\u3001\u8CE3\u8CA8\u6EA2\u50F9 +${nextLv * 3}%`,
        `\u{1F3DB}\uFE0F \u5DF2\u6295\u8D44\u3010${port2.name["zh-CN"]}\u3011\u5347\u81F3\u5546\u4F1A Lv.${nextLv}\uFF08\u82B1\u8D39 ${cost} \u4E24\uFF0C\u58F0\u671B +${PORT_INVEST_NOTORIETY_REWARD}\uFF09\uFF01\u4E70\u8D27\u6298\u6263 -${nextLv * 4}%\u3001\u5356\u8D27\u6EA2\u4EF7 +${nextLv * 3}%`,
        `\u{1F3DB}\uFE0F Invested in ${port2.name.en} to Lv.${nextLv} (${cost} taels, +${PORT_INVEST_NOTORIETY_REWARD} Renown)! Buy -${nextLv * 4}%, Sell +${nextLv * 3}%`
      );
      return { ok: true, messageI18n };
    }
    case "buy_treasure_map": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to buy a treasure map." };
      }
      if (ship.activeTreasureMap) {
        return { ok: false, error: "You already hold an active treasure map!" };
      }
      if (ship.treasuryGold < TREASURE_MAP_COST) {
        return { ok: false, error: `Need ${TREASURE_MAP_COST} taels silver.` };
      }
      ship.treasuryGold -= TREASURE_MAP_COST;
      const rolled = rollTreasureMap();
      ship.activeTreasureMap = rolled;
      callbacks.onCaptainStateChanged?.(ship);
      const rarityTw = rolled.rarity === "legendary" ? "\u50B3\u8AAA" : rolled.rarity === "epic" ? "\u53F2\u8A69" : "\u7A00\u6709";
      const rarityCn = rolled.rarity === "legendary" ? "\u4F20\u8BF4" : rolled.rarity === "epic" ? "\u53F2\u8BD7" : "\u7A00\u6709";
      const rarityEn = rolled.rarity === "legendary" ? "Legendary" : rolled.rarity === "epic" ? "Epic" : "Rare";
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F5FA}\uFE0F \u5DF2\u8CFC\u5165\u3010${rarityTw}\u85CF\u5BF6\u5716\u30FB${rolled.name["zh-TW"]}\u3011\uFF08\u82B1\u8CBB ${TREASURE_MAP_COST} \u5169\uFF09\uFF01${rolled.clue["zh-TW"]}`,
          `\u{1F5FA}\uFE0F \u5DF2\u8D2D\u5165\u3010${rarityCn}\u85CF\u5B9D\u56FE\u30FB${rolled.name["zh-CN"]}\u3011\uFF08\u82B1\u8D39 ${TREASURE_MAP_COST} \u4E24\uFF09\uFF01${rolled.clue["zh-CN"]}`,
          `\u{1F5FA}\uFE0F Purchased ${rarityEn} Treasure Map: ${rolled.name.en} (${TREASURE_MAP_COST} taels)! ${rolled.clue.en}`
        )
      };
    }
    case "bombard_port": {
      if (!ship.alive) return { ok: false, error: "Ship is sunk." };
      let targetPort = null;
      if (payload.portId) {
        targetPort = world2.ports.find((p) => p.id === payload.portId) ?? null;
      } else {
        let bestDistSq = LONG_SHOT_RANGE * LONG_SHOT_RANGE;
        for (const p of world2.ports) {
          const dx = p.x - ship.x;
          const dz = p.z - ship.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            targetPort = p;
          }
        }
      }
      if (!targetPort) {
        return { ok: false, error: "No port within bombardment range (520u)." };
      }
      const dist = Math.hypot(ship.x - targetPort.x, ship.z - targetPort.z);
      if (dist > LONG_SHOT_RANGE) {
        return { ok: false, error: "Target port is out of artillery range (520u)." };
      }
      const fort = world2.portForts.get(targetPort.id);
      if (!fort) {
        return { ok: false, error: "Target port fort not found." };
      }
      if (fort.occupiedByShipId === ship.id) {
        return { ok: false, error: "You already occupy this port." };
      }
      if (ship.longShotCd > 0) {
        return { ok: false, error: "Long-range artillery is reloading." };
      }
      const officerBonuses = getCombinedOfficerBonuses(ship);
      const figurehead = getActiveFigurehead(ship);
      const cabinBonuses = getCombinedCabinBonuses(
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars
      );
      const reloadBonus = officerBonuses.reloadBonus + (figurehead?.reloadBonus ?? 0) + cabinBonuses.reloadBonus + (ship.crewFeastTimer > 0 ? 0.15 : 0);
      ship.longShotCd = LONG_SHOT_COOLDOWN / (1 + reloadBonus);
      const siegeDmg = Math.max(
        1,
        Math.round(cannonDamageForShip(ship) * 2.2 * getFormationModifiers(ship.formation).dmgMult)
      );
      world2.pendingEvents.push({
        type: "fire",
        x: ship.x,
        y: 4.5,
        z: ship.z,
        shipId: ship.id,
        portId: targetPort.id
      });
      damagePortFort(world2, targetPort.id, ship, siegeDmg, callbacks);
      const occupiedNow = fort.occupiedByShipId === ship.id;
      return {
        ok: true,
        messageI18n: occupiedNow ? trilingual(
          `\u{1F3F4} \u5DF2\u653B\u514B\u3010${targetPort.name["zh-TW"]}\u3011\u4E26\u5C55\u958B 5 \u5206\u9418\u9650\u6642\u4F54\u9818\uFF01`,
          `\u{1F3F4} \u5DF2\u653B\u514B\u3010${targetPort.name["zh-CN"]}\u3011\u5E76\u5C55\u5F00 5 \u5206\u949F\u9650\u65F6\u5360\u9886\uFF01`,
          `\u{1F3F4} Captured ${targetPort.name.en} for 5 minutes!`
        ) : trilingual(
          `\u2694\uFE0F \u7832\u64CA\u3010${targetPort.name["zh-TW"]}\u3011\u8981\u585E\u9020\u6210 ${siegeDmg} \u50B7\u5BB3\uFF01\uFF08\u5269\u9918\u9632\u79A6 ${Math.round(fort.fortHp)}/${fort.maxFortHp}\uFF09`,
          `\u2694\uFE0F \u70AE\u51FB\u3010${targetPort.name["zh-CN"]}\u3011\u8981\u585E\u9020\u6210 ${siegeDmg} \u4F24\u5BB3\uFF01\uFF08\u5269\u4F59\u9632\u5FA1 ${Math.round(fort.fortHp)}/${fort.maxFortHp}\uFF09`,
          `\u2694\uFE0F Bombarded ${targetPort.name.en} fort for ${siegeDmg} DMG! (Fort HP ${Math.round(fort.fortHp)}/${fort.maxFortHp})`
        )
      };
    }
    case "donate_port": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to make a diplomatic donation." };
      }
      if (ship.treasuryGold < PORT_DONATE_COST) {
        return { ok: false, error: `Need ${PORT_DONATE_COST} taels silver.` };
      }
      ship.treasuryGold -= PORT_DONATE_COST;
      const newPortAff = adjustPortAffinity(ship, port2.id, 18);
      const newKingdomAff = adjustKingdomAffinity(ship, port2.kingdom, 8);
      const wasHostile = (ship.hostilePorts[port2.id] ?? 0) > 0;
      delete ship.hostilePorts[port2.id];
      callbacks.onCaptainStateChanged?.(ship);
      const portTier = getAffinityTier(newPortAff);
      const kName = KINGDOM_NAMES[port2.kingdom];
      const peaceTw = wasHostile ? "\u4E26\u89E3\u9664\u6575\u5C0D\u901A\u7DDD\uFF01" : "";
      const peaceCn = wasHostile ? "\u5E76\u89E3\u9664\u654C\u5BF9\u901A\u7F09\uFF01" : "";
      const peaceEn = wasHostile ? " & cleared port hostility!" : "";
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F54A}\uFE0F \u6350\u9280 ${PORT_DONATE_COST} \u5169\u8CD1\u6FDF\u3010${port2.name["zh-TW"]}\u3011\uFF01\u6E2F\u57E0\u53CB\u597D\u5EA6 +18\uFF08${newPortAff}\u30FB${portTier.label["zh-TW"]}\uFF09\u3001${kName["zh-TW"]}\u53CB\u597D\u5EA6 +8\uFF08${newKingdomAff}\uFF09${peaceTw}`,
          `\u{1F54A}\uFE0F \u6350\u94F6 ${PORT_DONATE_COST} \u4E24\u8D48\u6D4E\u3010${port2.name["zh-CN"]}\u3011\uFF01\u6E2F\u57E0\u53CB\u597D\u5EA6 +18\uFF08${newPortAff}\u30FB${portTier.label["zh-CN"]}\uFF09\u3001${kName["zh-CN"]}\u53CB\u597D\u5EA6 +8\uFF08${newKingdomAff}\uFF09${peaceCn}`,
          `\u{1F54A}\uFE0F Donated ${PORT_DONATE_COST} taels to ${port2.name.en}! Port Affinity +18 (${newPortAff}, ${portTier.label.en}), ${kName.en} Affinity +8 (${newKingdomAff})${peaceEn}`
        )
      };
    }
    case "donate_sect": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to offer sect tribute." };
      }
      let skillId = payload.skillId;
      if (!skillId) {
        for (const b of port2.buildings) {
          const found = b.choices.find((c) => c.effect === "learn_skill" && c.skillId);
          if (found?.skillId) {
            skillId = found.skillId;
            break;
          }
        }
      }
      const skill = skillId ? SECT_SKILLS[skillId] : void 0;
      if (!skillId || !skill) {
        return { ok: false, error: "Unknown sect skill." };
      }
      if (ship.treasuryGold < SECT_DONATE_COST) {
        return { ok: false, error: `Need ${SECT_DONATE_COST} taels silver.` };
      }
      ship.treasuryGold -= SECT_DONATE_COST;
      const newSectAff = adjustSectAffinity(ship, skillId, 20);
      callbacks.onCaptainStateChanged?.(ship);
      const sectTier = getSectAffinityTier(newSectAff);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u26E9\uFE0F \u656C\u737B ${SECT_DONATE_COST} \u5169\u9999\u706B\u9280\u4E88\u3010${skill.sectName["zh-TW"]}\u3011\uFF01\u9580\u6D3E\u53CB\u597D\u5EA6 +20\uFF08${newSectAff}\u30FB${sectTier.label["zh-TW"]}\uFF09`,
          `\u26E9\uFE0F \u656C\u732E ${SECT_DONATE_COST} \u4E24\u9999\u706B\u94F6\u4E88\u3010${skill.sectName["zh-CN"]}\u3011\uFF01\u95E8\u6D3E\u53CB\u597D\u5EA6 +20\uFF08${newSectAff}\u30FB${sectTier.label["zh-CN"]}\uFF09`,
          `\u26E9\uFE0F Offered ${SECT_DONATE_COST} taels tribute to ${skill.sectName.en}! Sect Affinity +20 (${newSectAff}, ${sectTier.label.en})`
        )
      };
    }
    case "dispatch_trade_route": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to dispatch a trade convoy." };
      }
      const route = TRADE_ROUTE_BY_ID[payload.routeId ?? ""];
      if (!route) {
        return { ok: false, error: "Unknown trade route." };
      }
      if (ship.activeTradeRoutes.length >= MAX_ACTIVE_TRADE_ROUTES) {
        return {
          ok: false,
          error: `Maximum ${MAX_ACTIVE_TRADE_ROUTES} active trade convoys at once.`
        };
      }
      if (ship.activeTradeRoutes.some((r) => r.routeId === route.id)) {
        return { ok: false, error: "A convoy is already sailing this trade route." };
      }
      const assignedOfficerId = payload.officerId ? payload.officerId : null;
      if (assignedOfficerId) {
        if (!OFFICER_DEFS[assignedOfficerId] || !ship.recruitedOfficers.includes(assignedOfficerId)) {
          return { ok: false, error: "You have not recruited this naval officer yet." };
        }
        if (ship.activeTradeRoutes.some((r) => r.officerId === assignedOfficerId)) {
          return {
            ok: false,
            error: "This officer is already commanding another active trade convoy."
          };
        }
      }
      if (ship.treasuryGold < route.costSilver) {
        return { ok: false, error: `Need ${route.costSilver} taels silver.` };
      }
      ship.treasuryGold -= route.costSilver;
      const expectedSilver = computeTradeRouteExpectedSilver(route, ship, assignedOfficerId);
      ship.activeTradeRoutes.push({
        routeId: route.id,
        officerId: assignedOfficerId,
        remainingSec: route.durationSec,
        totalSec: route.durationSec,
        expectedSilver
      });
      callbacks.onCaptainStateChanged?.(ship);
      const envoy = assignedOfficerId ? OFFICER_DEFS[assignedOfficerId] : void 0;
      const envoyTw = envoy ? `\uFF0C\u7279\u4F7F\u3010${envoy.name["zh-TW"]}\u3011\u62BC\u904B` : "";
      const envoyCn = envoy ? `\uFF0C\u7279\u4F7F\u3010${envoy.name["zh-CN"]}\u3011\u62BC\u8FD0` : "";
      const envoyEn = envoy ? ` with envoy ${envoy.name.en}` : "";
      return {
        ok: true,
        messageI18n: trilingual(
          `\u26F5 \u5DF2\u6D3E\u9063\u5546\u968A\u822A\u884C\u3010${route.name["zh-TW"]}\u3011${envoyTw}\uFF01\u6295\u5165 ${route.costSilver} \u5169\uFF0C\u9810\u8A08 ${route.durationSec} \u79D2\u5F8C\u56DE\u822A\u7372\u5229 ${expectedSilver} \u5169`,
          `\u26F5 \u5DF2\u6D3E\u9063\u5546\u961F\u822A\u884C\u3010${route.name["zh-CN"]}\u3011${envoyCn}\uFF01\u6295\u5165 ${route.costSilver} \u4E24\uFF0C\u9884\u8BA1 ${route.durationSec} \u79D2\u540E\u56DE\u822A\u83B7\u5229 ${expectedSilver} \u4E24`,
          `\u26F5 Dispatched convoy on ${route.name.en}${envoyEn}! Invested ${route.costSilver} taels; est. return ${expectedSilver} taels in ${route.durationSec}s`
        )
      };
    }
    case "claim_title": {
      const def = CAPTAIN_TITLE_BY_ID[payload.titleId ?? ""];
      if (!def) {
        return { ok: false, error: "Unknown captain title." };
      }
      if (ship.claimedTitles.includes(def.id)) {
        return { ok: false, error: "This captain title has already been claimed." };
      }
      const status = checkTitleUnlocked(ship, def);
      if (!status.unlocked) {
        return {
          ok: false,
          error: `Title requirements not met (${status.current}/${status.target}).`
        };
      }
      ship.claimedTitles.push(def.id);
      ship.treasuryGold += def.rewardSilver;
      ship.notoriety += def.rewardNotoriety;
      const coreGain = def.rewardDemonCores ?? 0;
      if (coreGain > 0) {
        ship.demonCores += coreGain;
      }
      if (!ship.activeTitleId) {
        ship.activeTitleId = def.id;
      }
      callbacks.onCaptainStateChanged?.(ship);
      const coreTw = coreGain > 0 ? `\u3001+${coreGain} \u5996\u6838` : "";
      const coreCn = coreGain > 0 ? `\u3001+${coreGain} \u5996\u6838` : "";
      const coreEn = coreGain > 0 ? `, +${coreGain} Demon Core` : "";
      return {
        ok: true,
        messageI18n: trilingual(
          `${def.icon} \u9054\u6210\u50B3\u5947\u6210\u5C31\u3010${def.name["zh-TW"]}\u3011\uFF01\u9818\u8CDE +${def.rewardSilver} \u5169\u3001+${def.rewardNotoriety} \u5A01\u540D${coreTw}`,
          `${def.icon} \u8FBE\u6210\u4F20\u5947\u6210\u5C31\u3010${def.name["zh-CN"]}\u3011\uFF01\u9886\u8D4F +${def.rewardSilver} \u4E24\u3001+${def.rewardNotoriety} \u5A01\u540D${coreCn}`,
          `${def.icon} Claimed Milestone Title [${def.name.en}]! +${def.rewardSilver} taels, +${def.rewardNotoriety} renown${coreEn}`
        )
      };
    }
    case "equip_title": {
      const nextId = payload.titleId ?? null;
      if (nextId === null) {
        ship.activeTitleId = null;
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            "\u5DF2\u5378\u4E0B\u8239\u9577\u6D6E\u7A7A\u7A31\u865F\u3002",
            "\u5DF2\u5378\u4E0B\u8239\u957F\u6D6E\u7A7A\u79F0\u53F7\u3002",
            "Unequipped captain floating title."
          )
        };
      }
      const def = CAPTAIN_TITLE_BY_ID[nextId];
      if (!def || !ship.claimedTitles.includes(def.id)) {
        return { ok: false, error: "You have not claimed this captain title yet." };
      }
      ship.activeTitleId = def.id;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `${def.icon} \u5DF2\u4F69\u6234\u50B3\u5947\u7A31\u865F\uFF1A\u3010${def.name["zh-TW"]}\u3011\uFF01`,
          `${def.icon} \u5DF2\u4F69\u6234\u4F20\u5947\u79F0\u53F7\uFF1A\u3010${def.name["zh-CN"]}\u3011\uFF01`,
          `${def.icon} Equipped Captain Title: [${def.name.en}]!`
        )
      };
    }
    case "resupply_fleet": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to resupply the fleet." };
      }
      ship.maxSupplies = getShipMaxSupplies(ship);
      const missing = Math.ceil(ship.maxSupplies - ship.supplies);
      if (missing <= 0) {
        return {
          ok: false,
          error: "Fleet supplies are already full.",
          messageI18n: trilingual(
            "\u8266\u968A\u53E3\u7CE7\u8207\u6DE1\u6C34\u5DF2\u6EFF\u5009\u3002",
            "\u8230\u961F\u53E3\u7CAE\u4E0E\u6DE1\u6C34\u5DF2\u6EE1\u4ED3\u3002",
            "Fleet supplies are already full."
          )
        };
      }
      const portInvestLv = ship.portInvestments[port2.id] ?? 0;
      const isOccupier = world2.portForts.get(port2.id)?.occupiedByShipId === ship.id;
      const kingdomTier = getKingdomRank(ship.kingdomRep[port2.kingdom] ?? 0).tier;
      const isFree = portInvestLv >= 5 || isOccupier || kingdomTier >= 2;
      const cost = isFree ? 0 : Math.max(5, Math.ceil(missing / 3));
      if (ship.treasuryGold < cost) {
        return {
          ok: false,
          error: "Not enough silver to resupply the fleet.",
          messageI18n: trilingual(
            `\u9280\u5169\u4E0D\u8DB3\uFF0C\u88DC\u7D66\u8266\u968A\u9700 ${cost} \u5169\u3002`,
            `\u94F6\u4E24\u4E0D\u8DB3\uFF0C\u8865\u7ED9\u8230\u961F\u9700 ${cost} \u4E24\u3002`,
            `Not enough silver \u2014 resupplying costs ${cost} taels.`
          )
        };
      }
      ship.treasuryGold -= cost;
      ship.supplies = ship.maxSupplies;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: isFree ? trilingual(
          `\u{1F35E} \u5DF2\u514D\u8CBB\u88DC\u8DB3\u8266\u968A\u6DE1\u6C34\u8207\u53E3\u7CE7\uFF08+${missing}\uFF0C\u6EFF\u5009 ${ship.maxSupplies}\uFF09\uFF01`,
          `\u{1F35E} \u5DF2\u514D\u8D39\u8865\u8DB3\u8230\u961F\u6DE1\u6C34\u4E0E\u53E3\u7CAE\uFF08+${missing}\uFF0C\u6EE1\u4ED3 ${ship.maxSupplies}\uFF09\uFF01`,
          `\u{1F35E} Fleet supplies fully restocked for FREE (+${missing}, ${ship.maxSupplies}/${ship.maxSupplies})!`
        ) : trilingual(
          `\u{1F35E} \u5DF2\u82B1\u8CBB ${cost} \u5169\u88DC\u8DB3\u8266\u968A\u6DE1\u6C34\u8207\u53E3\u7CE7\uFF08+${missing}\uFF0C\u6EFF\u5009 ${ship.maxSupplies}\uFF09\uFF01`,
          `\u{1F35E} \u5DF2\u82B1\u8D39 ${cost} \u4E24\u8865\u8DB3\u8230\u961F\u6DE1\u6C34\u4E0E\u53E3\u7CAE\uFF08+${missing}\uFF0C\u6EE1\u4ED3 ${ship.maxSupplies}\uFF09\uFF01`,
          `\u{1F35E} Restocked fleet supplies for ${cost} taels (+${missing}, ${ship.maxSupplies}/${ship.maxSupplies})!`
        )
      };
    }
    case "bank_deposit": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to use the maritime bank." };
      }
      const amt = Math.floor(payload.amount ?? 0);
      if (!Number.isFinite(amt) || amt <= 0) {
        return { ok: false, error: "Invalid deposit amount." };
      }
      if (ship.treasuryGold < amt) {
        return {
          ok: false,
          error: "Not enough silver to deposit.",
          messageI18n: trilingual(
            "\u96A8\u8EAB\u9280\u5169\u4E0D\u8DB3\uFF0C\u7121\u6CD5\u5B58\u5165\u9280\u865F\u3002",
            "\u968F\u8EAB\u94F6\u4E24\u4E0D\u8DB3\uFF0C\u65E0\u6CD5\u5B58\u5165\u94F6\u53F7\u3002",
            "Not enough silver on hand to deposit."
          )
        };
      }
      ship.treasuryGold -= amt;
      ship.bankSilver += amt;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F3E6} \u5DF2\u5B58\u5165\u56DB\u570B\u6D77\u5546\u9280\u865F ${amt} \u5169\uFF08\u91D1\u5EAB\u9918\u984D ${ship.bankSilver} \u5169\uFF09\u3002`,
          `\u{1F3E6} \u5DF2\u5B58\u5165\u56DB\u56FD\u6D77\u5546\u94F6\u53F7 ${amt} \u4E24\uFF08\u91D1\u5E93\u4F59\u989D ${ship.bankSilver} \u4E24\uFF09\u3002`,
          `\u{1F3E6} Deposited ${amt} taels into Four-Kingdom Bank (Vault: ${ship.bankSilver} taels).`
        )
      };
    }
    case "bank_withdraw": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to use the maritime bank." };
      }
      const amt = Math.floor(payload.amount ?? 0);
      if (!Number.isFinite(amt) || amt <= 0) {
        return { ok: false, error: "Invalid withdrawal amount." };
      }
      if (ship.bankSilver < amt) {
        return {
          ok: false,
          error: "Not enough silver in bank vault.",
          messageI18n: trilingual(
            "\u9280\u865F\u91D1\u5EAB\u9918\u984D\u4E0D\u8DB3\uFF0C\u7121\u6CD5\u63D0\u9818\u3002",
            "\u94F6\u53F7\u91D1\u5E93\u4F59\u989D\u4E0D\u8DB3\uFF0C\u65E0\u6CD5\u63D0\u9886\u3002",
            "Not enough silver in the bank vault to withdraw."
          )
        };
      }
      ship.bankSilver -= amt;
      ship.treasuryGold += amt;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F3E6} \u5DF2\u81EA\u56DB\u570B\u6D77\u5546\u9280\u865F\u63D0\u9818 ${amt} \u5169\uFF08\u91D1\u5EAB\u9918\u984D ${ship.bankSilver} \u5169\uFF09\u3002`,
          `\u{1F3E6} \u5DF2\u81EA\u56DB\u56FD\u6D77\u5546\u94F6\u53F7\u63D0\u9886 ${amt} \u4E24\uFF08\u91D1\u5E93\u4F59\u989D ${ship.bankSilver} \u4E24\uFF09\u3002`,
          `\u{1F3E6} Withdrew ${amt} taels from Four-Kingdom Bank (Vault: ${ship.bankSilver} taels).`
        )
      };
    }
    case "buy_insurance": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to purchase cargo insurance." };
      }
      if (ship.treasuryGold < INSURANCE_COST) {
        return {
          ok: false,
          error: "Not enough silver to purchase cargo insurance.",
          messageI18n: trilingual(
            `\u9280\u5169\u4E0D\u8DB3\uFF0C\u6295\u4FDD\u6D77\u5546\u8CA8\u904B\u96AA\u9700 ${INSURANCE_COST} \u5169\u3002`,
            `\u94F6\u4E24\u4E0D\u8DB3\uFF0C\u6295\u4FDD\u6D77\u5546\u8D27\u8FD0\u9669\u9700 ${INSURANCE_COST} \u4E24\u3002`,
            `Not enough silver \u2014 cargo insurance costs ${INSURANCE_COST} taels.`
          )
        };
      }
      ship.treasuryGold -= INSURANCE_COST;
      ship.insuranceUntil = Math.min(
        nowMs + INSURANCE_MAX_DURATION_MS,
        Math.max(nowMs, ship.insuranceUntil) + INSURANCE_DURATION_MS
      );
      callbacks.onCaptainStateChanged?.(ship);
      const minsLeft = Math.max(1, Math.round((ship.insuranceUntil - nowMs) / 6e4));
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F6E1}\uFE0F \u5DF2\u6295\u4FDD\u56DB\u570B\u6D77\u5546\u8CA8\u904B\u96AA\uFF08\u82B1\u8CBB ${INSURANCE_COST} \u5169\uFF0C\u4FDD\u969C\u5C1A\u9918 ${minsLeft} \u5206\u9418\uFF0C\u6C89\u8239\u53EF\u7372 80% \u8CA8\u640D\u7406\u8CE0\u5165\u9280\u865F\uFF09\uFF01`,
          `\u{1F6E1}\uFE0F \u5DF2\u6295\u4FDD\u56DB\u56FD\u6D77\u5546\u8D27\u8FD0\u9669\uFF08\u82B1\u8D39 ${INSURANCE_COST} \u4E24\uFF0C\u4FDD\u969C\u5C1A\u4F59 ${minsLeft} \u5206\u949F\uFF0C\u6C89\u8239\u53EF\u83B7 80% \u8D27\u635F\u7406\u8D54\u5165\u94F6\u53F7\uFF09\uFF01`,
          `\u{1F6E1}\uFE0F Cargo Insurance active (${INSURANCE_COST} taels, ${minsLeft} min coverage \u2014 80% loss payout to bank on sink)!`
        )
      };
    }
    case "sign_marque": {
      if (!port2) {
        return { ok: false, error: "Must be docked at a port to sign a Letter of Marque." };
      }
      if (!isMarqueKingdom(port2.kingdom)) {
        return {
          ok: false,
          error: "Only the Four Kingdoms issue Royal Letters of Marque.",
          messageI18n: trilingual(
            "\u50C5\u5546\u696D\u5171\u548C\u3001\u9806\u5929\u738B\u671D\u3001\u6708\u51FA\u5E1D\u570B\u3001\u9577\u5CF0\u6C11\u570B\u56DB\u570B\u6E2F\u53E3\u53EF\u7C3D\u7F72\u738B\u5BA4\u79C1\u63A0\u7279\u8A31\u72C0\u3002",
            "\u4EC5\u5546\u4E1A\u5171\u548C\u3001\u987A\u5929\u738B\u671D\u3001\u6708\u51FA\u5E1D\u56FD\u3001\u957F\u5CF0\u6C11\u56FD\u56DB\u56FD\u6E2F\u53E3\u53EF\u7B7E\u7F72\u738B\u5BA4\u79C1\u63A0\u7279\u8BB8\u72B6\u3002",
            "Only ports of the Four Kingdoms issue Royal Letters of Marque."
          )
        };
      }
      const targetKingdom = port2.kingdom;
      if (ship.marqueKingdom === targetKingdom) {
        return {
          ok: false,
          error: "You already hold this kingdom\u2019s Letter of Marque.",
          messageI18n: trilingual(
            `\u60A8\u5DF2\u6301\u6709\u3010${LETTERS_OF_MARQUE[targetKingdom].name["zh-TW"]}\u3011\u3002`,
            `\u60A8\u5DF2\u6301\u6709\u3010${LETTERS_OF_MARQUE[targetKingdom].name["zh-CN"]}\u3011\u3002`,
            `You already hold the ${LETTERS_OF_MARQUE[targetKingdom].name.en}.`
          )
        };
      }
      const affinity = ship.kingdomAffinity[targetKingdom] ?? 0;
      const cost = affinity >= 40 ? 0 : LETTER_OF_MARQUE_COST;
      if (ship.treasuryGold < cost) {
        return {
          ok: false,
          error: `Need ${cost} taels silver to sign this Letter of Marque.`,
          messageI18n: trilingual(
            `\u9280\u5169\u4E0D\u8DB3\uFF0C\u7C3D\u7F72\u7279\u8A31\u72C0\u9700 ${cost} \u5169\uFF08\u6216\u5C07\u672C\u570B\u597D\u611F\u63D0\u5347\u81F3 40 \u4EE5\u4E0A\u514D\u9280\u7C3D\u7F72\uFF09\u3002`,
            `\u94F6\u4E24\u4E0D\u8DB3\uFF0C\u7B7E\u7F72\u7279\u8BB8\u72B6\u9700 ${cost} \u4E24\uFF08\u6216\u5C06\u672C\u56FD\u597D\u611F\u63D0\u5347\u81F3 40 \u4EE5\u4E0A\u514D\u94F6\u7B7E\u7F72\uFF09\u3002`,
            `Not enough silver \u2014 signing costs ${cost} taels (or reach 40+ Kingdom Affinity to sign free).`
          )
        };
      }
      ship.treasuryGold -= cost;
      ship.marqueKingdom = targetKingdom;
      const prevMaxHp = ship.maxHp;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      callbacks.onCaptainStateChanged?.(ship);
      const def = LETTERS_OF_MARQUE[targetKingdom];
      const costLabelTw = cost === 0 ? "\u53CB\u597D\u514D\u9280\u6555\u5C01" : `\u82B1\u8CBB ${cost} \u5169`;
      const costLabelCn = cost === 0 ? "\u53CB\u597D\u514D\u94F6\u6555\u5C01" : `\u82B1\u8D39 ${cost} \u4E24`;
      const costLabelEn = cost === 0 ? "waived via 40+ Affinity" : `${cost} taels`;
      return {
        ok: true,
        messageI18n: trilingual(
          `${def.icon} \u5DF2\u7C3D\u7F72\u3010${def.name["zh-TW"]}\u3011\uFF08${costLabelTw}\uFF09\uFF1A${def.perkLabel["zh-TW"]}`,
          `${def.icon} \u5DF2\u7B7E\u7F72\u3010${def.name["zh-CN"]}\u3011\uFF08${costLabelCn}\uFF09\uFF1A${def.perkLabel["zh-CN"]}`,
          `${def.icon} Signed ${def.name.en} (${costLabelEn}): ${def.perkLabel.en}`
        )
      };
    }
    case "revoke_marque": {
      if (!ship.marqueKingdom) {
        return {
          ok: false,
          error: "You do not currently hold a Letter of Marque.",
          messageI18n: trilingual(
            "\u76EE\u524D\u5C1A\u672A\u7C3D\u7F72\u4EFB\u4F55\u738B\u5BA4\u79C1\u63A0\u7279\u8A31\u72C0\u3002",
            "\u76EE\u524D\u5C1A\u672A\u7B7E\u7F72\u4EFB\u4F55\u738B\u5BA4\u79C1\u63A0\u7279\u8BB8\u72B6\u3002",
            "You do not currently hold a Letter of Marque."
          )
        };
      }
      const prevDef = LETTERS_OF_MARQUE[ship.marqueKingdom];
      ship.marqueKingdom = null;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        null
      );
      ship.hp = Math.min(ship.maxHp, ship.hp);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `\u{1F4DC} \u5DF2\u7E73\u9084\u3010${prevDef.name["zh-TW"]}\u3011\uFF0C\u6062\u5FA9\u81EA\u7531\u822A\u5546\u8EAB\u5206\u3002`,
          `\u{1F4DC} \u5DF2\u7F34\u8FD8\u3010${prevDef.name["zh-CN"]}\u3011\uFF0C\u6062\u590D\u81EA\u7531\u822A\u5546\u8EAB\u5206\u3002`,
          `\u{1F4DC} Revoked ${prevDef.name.en} \u2014 restored independent captain status.`
        )
      };
    }
    default:
      return { ok: false, error: "Unknown port action." };
  }
}
function updateAiShip(world2, ship, dt) {
  ship.aiTimer -= dt;
  const input = ship.input;
  input.firePort = false;
  input.fireStarboard = false;
  input.fireAuto = false;
  input.brace = false;
  input.useSkill = false;
  input.sailStepDelta = 0;
  const home = AI_FLEET_BY_ID.get(ship.id);
  let target = null;
  let bestDist = ship.kind === "merchant" ? 280 : 400;
  for (const other of world2.ships.values()) {
    if (other.id === ship.id || !other.alive || other.inSafeHarbor) continue;
    if (ship.kind === "merchant" && other.id !== ship.lastAttackerId) continue;
    if (ship.kind === "pirate" && (other.kind === "pirate" || other.kind === "demon")) continue;
    if (ship.kind === "demon" && (other.kind === "demon" || other.kind === "pirate")) continue;
    if (ship.kind === "demon" && !ship.isSeaSerpent && other.z > DEMON_MIN_PATROL_Z + 40) continue;
    const d = Math.hypot(other.x - ship.x, other.z - ship.z);
    if (d < bestDist) {
      bestDist = d;
      target = other;
    }
  }
  if (target) {
    ship.aiState = bestDist < 150 ? "broadside" : "chase";
    const dx = target.x - ship.x;
    const dz = target.z - ship.z;
    const angleToTarget = Math.atan2(dx, dz);
    if (ship.aiState === "broadside") {
      const desiredA = normalizeAngle(angleToTarget + Math.PI / 2);
      const desiredB = normalizeAngle(angleToTarget - Math.PI / 2);
      const errA = Math.abs(normalizeAngle(desiredA - ship.heading));
      const errB = Math.abs(normalizeAngle(desiredB - ship.heading));
      const goal = errA <= errB ? desiredA : desiredB;
      const err = normalizeAngle(goal - ship.heading);
      input.rudder = clampNumber(err * 2.2, -1, 1);
      ship.sailLevel = 1;
      const star = starboardVector(ship.heading);
      const dotStar = (dx * star.x + dz * star.z) / Math.max(1, bestDist);
      if (Math.abs(dotStar) > 0.72) {
        if (dotStar > 0 && ship.starboardCooldown <= 0) input.fireStarboard = true;
        if (dotStar < 0 && ship.portCooldown <= 0) input.firePort = true;
      }
      if (ship.hp < ship.maxHp * 0.4 && ship.braceCooldown <= 0) {
        input.brace = true;
      }
    } else {
      const err = normalizeAngle(angleToTarget - ship.heading);
      input.rudder = clampNumber(err * 2, -1, 1);
      ship.sailLevel = 2;
    }
  } else {
    ship.aiState = "patrol";
    ship.sailLevel = ship.kind === "merchant" ? 1 : 2;
    if (ship.aiTimer <= 0 || Math.hypot(ship.aiTargetX - ship.x, ship.aiTargetZ - ship.z) < 120) {
      ship.aiTimer = 10 + Math.random() * 10;
      const wantedHome = ship.wantedBountyId ? WANTED_BOUNTY_BY_ID[ship.wantedBountyId] : void 0;
      const hx = ship.isSeaSerpent ? SEA_SERPENT_HOME_X : ship.isBoss ? DEMON_BOSS_HOME_X : wantedHome ? wantedHome.patrolX : home?.homeX ?? gridToWorldX(30);
      const hz = ship.isSeaSerpent ? SEA_SERPENT_HOME_Z : ship.isBoss ? DEMON_BOSS_HOME_Z : wantedHome ? wantedHome.patrolZ : home?.homeZ ?? gridToWorldZ(25);
      const pr = ship.isSeaSerpent ? 1100 : ship.isBoss || wantedHome ? 900 : home?.patrolRadius ?? 1200;
      for (let t = 0; t < 32; t++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * pr;
        const tx = clampNumber(hx + Math.sin(a) * r, -WORLD_CLAMP_X + 180, WORLD_CLAMP_X - 180);
        let tz = clampNumber(hz + Math.cos(a) * r, -WORLD_CLAMP_Z + 180, WORLD_CLAMP_Z - 180);
        if (ship.kind === "demon" && !ship.isSeaSerpent) {
          tz = Math.min(tz, DEMON_MAX_WAYPOINT_Z);
        }
        if (!isLandWorld(tx, tz) && isClearOfPorts(tx, tz, 60, world2.ports)) {
          ship.aiTargetX = tx;
          ship.aiTargetZ = tz;
          break;
        }
      }
    }
    const desired = Math.atan2(ship.aiTargetX - ship.x, ship.aiTargetZ - ship.z);
    const err = normalizeAngle(desired - ship.heading);
    input.rudder = clampNumber(err * 1.6, -1, 1);
  }
  if (ship.kind === "demon" && !ship.isSeaSerpent && ship.z > DEMON_MIN_PATROL_Z) {
    const northErr = normalizeAngle(Math.PI - ship.heading);
    input.rudder = clampNumber(northErr * 2.8, -1, 1);
    ship.sailLevel = 2;
  }
  const fwdAi = forwardVector(ship.heading);
  if (isLandWorld(ship.x + fwdAi.x * 180, ship.z + fwdAi.z * 180)) {
    const leftClear = !isLandWorld(
      ship.x + Math.sin(ship.heading + 0.75) * 200,
      ship.z + Math.cos(ship.heading + 0.75) * 200
    );
    input.rudder = leftClear ? 1 : -1;
  }
  for (const port2 of world2.ports) {
    const dx = port2.x - ship.x;
    const dz = port2.z - ship.z;
    const d = Math.hypot(dx, dz);
    const avoidR = port2.radius + 60;
    if (d < avoidR) {
      const away = Math.atan2(-dx, -dz);
      const err = normalizeAngle(away - ship.heading);
      input.rudder = clampNumber(err * 3, -1, 1);
      break;
    }
  }
}
function stepSimulation(world2, dt, callbacks = {}) {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  world2.tick += 1;
  world2.time += clampedDt;
  world2.windAngle = normalizeAngle(world2.windAngle + Math.sin(world2.time * 0.065) * 0.045 * clampedDt);
  world2.windSpeed = 12 + Math.sin(world2.time * 0.11) * 3.5;
  world2.timeOfDay = (world2.timeOfDay + clampedDt / 360) % 1;
  world2.weatherTimer -= clampedDt;
  if (world2.weatherTimer <= 0) {
    world2.weather = pickNextWeather(world2.weather);
    world2.weatherTimer = 75 + Math.random() * 35;
    world2.pendingEvents.push({
      type: "weather_change",
      x: 0,
      y: 0,
      z: 0,
      text: world2.weather,
      textI18n: WEATHER_ANNOUNCEMENTS[world2.weather]
    });
  }
  world2.marketEventTimer -= clampedDt;
  if (world2.marketEvent) {
    world2.marketEvent.remainingSec = Math.max(0, Math.ceil(world2.marketEventTimer));
  }
  if (world2.marketEventTimer <= 0) {
    rotateMarketEvent(world2);
  }
  world2.seaEncounterTimer -= clampedDt;
  if (world2.seaEncounter) {
    world2.seaEncounter.remainingSec = Math.max(0, Math.ceil(world2.seaEncounterTimer));
  }
  if (world2.seaEncounterTimer <= 0) {
    spawnSeaEncounter(world2);
  }
  if (world2.bossRespawnTimer > 0) {
    world2.bossRespawnTimer = Math.max(0, world2.bossRespawnTimer - clampedDt);
    if (world2.bossRespawnTimer <= 0 && !world2.ships.has(DEMON_BOSS_ID)) {
      const boss = spawnDemonBoss(world2);
      const spawnText = trilingual(
        "\u5317\u6E9F\u5BD2\u6F6E\u6E67\u52D5\uFF01\u3010\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8266\u3011\u518D\u5EA6\u73FE\u8EAB\u5317\u65B9\u6D77\u57DF\uFF01",
        "\u5317\u6E9F\u5BD2\u6F6E\u6D8C\u52A8\uFF01\u3010\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8230\u3011\u518D\u5EA6\u73B0\u8EAB\u5317\u65B9\u6D77\u57DF\uFF01",
        "Northern frost surges! The Frost-Tail Dreadnought has returned to the northern sea!"
      );
      world2.pendingEvents.push({
        type: "boss_spawn",
        x: boss.x,
        y: 4,
        z: boss.z,
        shipId: boss.id,
        text: spawnText.en,
        textI18n: spawnText
      });
    }
  }
  if (world2.serpentRespawnTimer > 0) {
    world2.serpentRespawnTimer = Math.max(0, world2.serpentRespawnTimer - clampedDt);
    if (world2.serpentRespawnTimer <= 0 && !world2.ships.has(SEA_SERPENT_ID)) {
      const serpent = spawnSeaSerpent(world2);
      const spawnText = trilingual(
        "\u897F\u5357\u6DF1\u6D77\u6697\u6F6E\u7FFB\u6E67\uFF01\u3010\u6EC4\u6D77\u7384\u86DF\u30FB\u842C\u6D0B\u7384\u9C57\u3011\u518D\u5EA6\u6D6E\u51FA\u842C\u6D0B\u6D77\u57DF\uFF01",
        "\u897F\u5357\u6DF1\u6D77\u6697\u6F6E\u7FFB\u6D8C\uFF01\u3010\u6CA7\u6D77\u7384\u86DF\u30FB\u4E07\u6D0B\u7384\u9CDE\u3011\u518D\u5EA6\u6D6E\u51FA\u4E07\u6D0B\u6D77\u57DF\uFF01",
        "Deep currents surge in the southwest! The Abyssal Sea Serpent has resurfaced!"
      );
      world2.pendingEvents.push({
        type: "boss_spawn",
        x: serpent.x,
        y: 4,
        z: serpent.z,
        shipId: serpent.id,
        text: spawnText.en,
        textI18n: spawnText
      });
    }
  }
  if (world2.wantedRespawnTimers.length > 0) {
    for (let i = world2.wantedRespawnTimers.length - 1; i >= 0; i--) {
      world2.wantedRespawnTimers[i] -= clampedDt;
      if (world2.wantedRespawnTimers[i] <= 0) {
        world2.wantedRespawnTimers.splice(i, 1);
        let activeWantedCount = 0;
        for (const s of world2.ships.values()) {
          if (s.alive && s.wantedBountyId) activeWantedCount += 1;
        }
        if (activeWantedCount < MAX_ACTIVE_WANTED_LORDS) {
          spawnWantedPirateLord(world2);
        }
      }
    }
  }
  const weatherWindDelta = world2.weather === "monsoon" ? 0.2 : world2.weather === "storm" ? 0.1 : world2.weather === "frost_mist" ? -0.06 : 0;
  for (const ship of world2.ships.values()) {
    if (!ship.alive) {
      if (ship.isBoss || ship.wantedBountyId) continue;
      ship.respawnTimer -= clampedDt;
      if (ship.respawnTimer <= 0) {
        let spawn;
        if (ship.kind === "player") {
          spawn = findSpawnPointAtPort(STARTER_PORT_ID);
        } else {
          const home = AI_FLEET_BY_ID.get(ship.id);
          const hx = home?.homeX ?? gridToWorldX(30);
          const hz = home?.homeZ ?? gridToWorldZ(25);
          const pr = home?.patrolRadius ?? 1100;
          const fallbackNudged = nudgeClearOfPorts(
            hx,
            ship.kind === "demon" ? Math.min(hz, DEMON_MAX_WAYPOINT_Z) : hz,
            55,
            world2.ports
          );
          const fallback = findNearestWater(fallbackNudged.x, fallbackNudged.z);
          spawn = { x: fallback.x, z: fallback.z, heading: Math.random() * Math.PI * 2 };
          for (let tries = 0; tries < 28; tries++) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * (pr * 0.7);
            const tx = clampNumber(hx + Math.sin(a) * r, -WORLD_CLAMP_X + 140, WORLD_CLAMP_X - 140);
            let tz = clampNumber(hz + Math.cos(a) * r, -WORLD_CLAMP_Z + 140, WORLD_CLAMP_Z - 140);
            if (ship.kind === "demon") tz = Math.min(tz, DEMON_MAX_WAYPOINT_Z);
            if (!isLandWorld(tx, tz) && isClearOfPorts(tx, tz, 55, world2.ports)) {
              spawn = { x: tx, z: tz, heading: a };
              break;
            }
          }
          ship.cargoGold = defaultAiCargoGold(ship.kind);
          ship.sailLevel = 2;
        }
        ship.x = spawn.x;
        ship.z = spawn.z;
        ship.heading = spawn.heading;
        ship.speed = 0;
        ship.turnVel = 0;
        ship.heel = 0;
        ship.hp = ship.maxHp;
        ship.alive = true;
        ship.lastAttackerId = null;
        ship.portCooldown = 0;
        ship.starboardCooldown = 0;
        ship.longShotCd = 0;
        ship.boardingCd = 0;
        ship.braceCooldown = 0;
        ship.braceTimer = 0;
        ship.skillCooldown = 0;
        ship.windBuffTimer = 0;
        ship.crewFeastTimer = 0;
        ship.burnTimer = 0;
        ship.sailCrippleTimer = 0;
        ship.escortCooldowns = ship.escorts.map(() => 0);
        if (ship.kind === "player") {
          ship.maxSupplies = getShipMaxSupplies(ship);
          ship.supplies = ship.maxSupplies;
          ship.supplyGatherCooldown = 0;
        }
        ship.inSafeHarbor = isInsideSafeHarbor(ship.x, ship.z, world2.ports);
        ship.dockedPortId = findNearestDockablePort(ship.x, ship.z, world2.ports)?.id ?? null;
      }
      continue;
    }
    ship.portCooldown = Math.max(0, ship.portCooldown - clampedDt);
    ship.starboardCooldown = Math.max(0, ship.starboardCooldown - clampedDt);
    ship.longShotCd = Math.max(0, ship.longShotCd - clampedDt);
    ship.boardingCd = Math.max(0, ship.boardingCd - clampedDt);
    for (const pid of Object.keys(ship.hostilePorts)) {
      const rem = ship.hostilePorts[pid] - clampedDt;
      if (rem <= 0) delete ship.hostilePorts[pid];
      else ship.hostilePorts[pid] = rem;
    }
    ship.braceCooldown = Math.max(0, ship.braceCooldown - clampedDt);
    ship.braceTimer = Math.max(0, ship.braceTimer - clampedDt);
    ship.skillCooldown = Math.max(0, ship.skillCooldown - clampedDt);
    ship.windBuffTimer = Math.max(0, ship.windBuffTimer - clampedDt);
    ship.crewFeastTimer = Math.max(0, ship.crewFeastTimer - clampedDt);
    ship.sailCrippleTimer = Math.max(0, ship.sailCrippleTimer - clampedDt);
    if (ship.inSafeHarbor) {
      ship.burnTimer = 0;
    } else if (ship.burnTimer > 0) {
      const activeBurnDt = Math.min(ship.burnTimer, clampedDt);
      ship.burnTimer = Math.max(0, ship.burnTimer - clampedDt);
      const burnDps = ship.isBoss || ship.kind === "demon" ? 12 : FIRE_SHOT_DPS;
      const burnDmg = burnDps * activeBurnDt;
      ship.hp = Math.max(0, ship.hp - burnDmg);
      const burnAttacker = ship.lastAttackerId ? world2.ships.get(ship.lastAttackerId) ?? null : null;
      if (ship.isSeaSerpent && burnAttacker) {
        world2.serpentDamageByShip[burnAttacker.id] = (world2.serpentDamageByShip[burnAttacker.id] ?? 0) + burnDmg;
      } else if (ship.isBoss && burnAttacker) {
        world2.bossDamageByShip[burnAttacker.id] = (world2.bossDamageByShip[burnAttacker.id] ?? 0) + burnDmg;
      }
      if (ship.hp <= 0) {
        handleShipSunk(world2, burnAttacker, ship, callbacks);
        continue;
      }
    }
    const activeFigurehead = getActiveFigurehead(ship);
    const cabinBonuses = getCombinedCabinBonuses(
      ship.shipCabins,
      ship.cabinOfficers,
      ship.officerStars
    );
    const totalRegenPerSec = (activeFigurehead?.regenPerSec ?? 0) + cabinBonuses.regenPerSec;
    if (totalRegenPerSec > 0 && ship.alive && ship.hp < ship.maxHp && ship.burnTimer <= 0) {
      ship.hp = Math.min(ship.maxHp, ship.hp + totalRegenPerSec * clampedDt);
    }
    let supplyRatio = 1;
    if (ship.kind === "player") {
      ship.maxSupplies = getShipMaxSupplies(ship);
      ship.supplies = Math.min(ship.supplies, ship.maxSupplies);
      ship.supplyGatherCooldown = Math.max(0, ship.supplyGatherCooldown - clampedDt);
      if (!ship.inSafeHarbor && ship.sailLevel > 0) {
        const cabinInfirmaryCount = ship.shipCabins.filter((c) => c === "infirmary").length;
        const supplyDrain = 0.28 * (ship.sailLevel / 2) * (1 - Math.min(0.4, cabinInfirmaryCount * 0.12));
        ship.supplies = Math.max(0, ship.supplies - supplyDrain * clampedDt);
      }
      supplyRatio = ship.supplies / Math.max(1, ship.maxSupplies);
      if (supplyRatio >= 0.6 && !ship.inSafeHarbor && ship.sailLevel > 0 && ship.burnTimer <= 0 && ship.portCooldown <= 0 && ship.starboardCooldown <= 0 && ship.hp < ship.maxHp) {
        ship.hp = Math.min(ship.maxHp, ship.hp + 1.2 * clampedDt);
      }
    }
    if (ship.kind === "player") {
      const totalInvestLv = getTotalInvestLevels(ship.portInvestments);
      if (totalInvestLv > 0 || ship.bankSilver >= 50) {
        ship.dividendTimer -= clampedDt;
        if (ship.dividendTimer <= 0) {
          ship.dividendTimer = 60;
          if (totalInvestLv > 0) {
            const payout = totalInvestLv * PORT_INVEST_DIVIDEND_PER_LV;
            ship.treasuryGold += payout;
            const divText = trilingual(
              `\u{1F4B0} \u842C\u6D0B\u5546\u6703\u5206\u7D05\u5165\u5E33\uFF01\u6295\u8CC7\u7E3D\u7D1A\u6578 Lv.${totalInvestLv}\uFF0C\u7372\u5229 +${payout} \u5169`,
              `\u{1F4B0} \u4E07\u6D0B\u5546\u4F1A\u5206\u7EA2\u5165\u8D26\uFF01\u6295\u8D44\u603B\u7EA7\u6570 Lv.${totalInvestLv}\uFF0C\u83B7\u5229 +${payout} \u4E24`,
              `\u{1F4B0} Maritime Guild dividend paid! Total Invest Lv.${totalInvestLv} earned +${payout} taels`
            );
            world2.pendingEvents.push({
              type: "dividend_payout",
              x: ship.x,
              y: 4,
              z: ship.z,
              shipId: ship.id,
              amount: payout,
              text: divText.en,
              textI18n: divText
            });
            callbacks.onCaptainStateChanged?.(ship);
          }
          if (ship.bankSilver >= 50) {
            const rate = 0.02 + (ship.officerDeck?.quartermaster ? 5e-3 : 0);
            const interest = Math.min(120, Math.max(1, Math.floor(ship.bankSilver * rate)));
            ship.bankSilver += interest;
            const intText = trilingual(
              `\u{1F3E6} \u56DB\u570B\u6D77\u5546\u9280\u865F\u8A08\u606F\u5165\u5E33\uFF01\u91D1\u5EAB\u5229\u606F +${interest} \u5169\uFF08\u9918\u984D ${ship.bankSilver} \u5169\uFF09`,
              `\u{1F3E6} \u56DB\u56FD\u6D77\u5546\u94F6\u53F7\u8BA1\u606F\u5165\u8D26\uFF01\u91D1\u5E93\u5229\u606F +${interest} \u4E24\uFF08\u4F59\u989D ${ship.bankSilver} \u4E24\uFF09`,
              `\u{1F3E6} Four-Kingdom Bank interest credited! +${interest} taels (Vault: ${ship.bankSilver} taels)`
            );
            world2.pendingEvents.push({
              type: "bank_interest",
              x: ship.x,
              y: 4,
              z: ship.z,
              shipId: ship.id,
              amount: interest,
              text: intText.en,
              textI18n: intText
            });
            callbacks.onCaptainStateChanged?.(ship);
          }
        }
      }
      if (ship.activeTradeRoutes.length > 0) {
        const remainingRoutes = [];
        for (const r of ship.activeTradeRoutes) {
          r.remainingSec -= clampedDt;
          if (r.remainingSec > 0) {
            remainingRoutes.push(r);
            continue;
          }
          const route = TRADE_ROUTE_BY_ID[r.routeId];
          ship.treasuryGold += r.expectedSilver;
          ship.convoysCompleted += 1;
          const renownGain = route?.rewardNotoriety ?? 0;
          const affinityGain = route?.rewardAffinity ?? 0;
          const coresGain = route?.rewardDemonCores ?? 0;
          if (renownGain > 0) {
            ship.notoriety += renownGain;
          }
          if (coresGain > 0) {
            ship.demonCores += coresGain;
          }
          if (route && affinityGain > 0) {
            adjustPortAffinity(ship, route.fromPortId, affinityGain);
            adjustKingdomAffinity(ship, route.kingdom, affinityGain);
          }
          const routeNameTw = route?.name["zh-TW"] ?? r.routeId;
          const routeNameCn = route?.name["zh-CN"] ?? r.routeId;
          const routeNameEn = route?.name.en ?? r.routeId;
          const off = r.officerId ? OFFICER_DEFS[r.officerId] : void 0;
          const envoyTw = off ? `\uFF08\u62BC\u904B\u7279\u4F7F\uFF1A${off.name["zh-TW"]}\uFF09` : "";
          const envoyCn = off ? `\uFF08\u62BC\u8FD0\u7279\u4F7F\uFF1A${off.name["zh-CN"]}\uFF09` : "";
          const envoyEn = off ? ` (Envoy: ${off.name.en})` : "";
          const coreTw = coresGain > 0 ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${coresGain}` : "";
          const coreCn = coresGain > 0 ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${coresGain}` : "";
          const coreEn = coresGain > 0 ? `, +${coresGain} Demon Core` : "";
          const convoyText = trilingual(
            `\u26F5 \u5546\u968A\u51F1\u65CB\u3010${routeNameTw}\u3011${envoyTw}\uFF01\u7372\u5229 +${r.expectedSilver} \u5169\u3001\u8072\u671B +${renownGain}\u3001\u53CB\u597D +${affinityGain}${coreTw}`,
            `\u26F5 \u5546\u961F\u51EF\u65CB\u3010${routeNameCn}\u3011${envoyCn}\uFF01\u83B7\u5229 +${r.expectedSilver} \u4E24\u3001\u58F0\u671B +${renownGain}\u3001\u53CB\u597D +${affinityGain}${coreCn}`,
            `\u26F5 Trade convoy returned from ${routeNameEn}${envoyEn}! +${r.expectedSilver} taels, +${renownGain} Renown, +${affinityGain} Affinity${coreEn}`
          );
          world2.pendingEvents.push({
            type: "trade_route_complete",
            x: ship.x,
            y: 4,
            z: ship.z,
            shipId: ship.id,
            portId: route?.fromPortId,
            amount: r.expectedSilver,
            text: convoyText.en,
            textI18n: convoyText
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
        ship.activeTradeRoutes = remainingRoutes;
      }
    }
    if (ship.kind !== "player") {
      updateAiShip(world2, ship, clampedDt);
    }
    if (ship.isBoss && ship.alive) {
      let playerNearby = false;
      for (const other of world2.ships.values()) {
        if (other.kind !== "player" || !other.alive || other.inSafeHarbor) continue;
        if (Math.hypot(other.x - ship.x, other.z - ship.z) <= 170) {
          playerNearby = true;
          break;
        }
      }
      if (playerNearby) {
        const defaultCd = ship.isSeaSerpent ? 12 : 10;
        ship.bossPulseCooldown = (ship.bossPulseCooldown ?? defaultCd) - clampedDt;
        if (ship.bossPulseCooldown <= 0) {
          const pulseDmg = ship.isSeaSerpent ? 32 : 36;
          ship.bossPulseCooldown = ship.isSeaSerpent ? 15 : 14;
          const pulseText = ship.isSeaSerpent ? trilingual(
            "\u6EC4\u6D77\u7384\u86DF\u6380\u52D5\u842C\u6D0B\u72C2\u6F6E\uFF01",
            "\u6CA7\u6D77\u7384\u86DF\u6380\u52A8\u4E07\u6D0B\u72C2\u6F6E\uFF01",
            "Abyssal Sea Serpent unleashes a Tidal Surge!"
          ) : trilingual(
            "\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8266\u91CB\u653E\u5BD2\u6E9F\u51CD\u6D6A\uFF01",
            "\u7384\u51B0\u4E03\u5C3E\u5996\u6BCD\u8230\u91CA\u653E\u5BD2\u6E9F\u51BB\u6D6A\uFF01",
            "Frost-Tail Dreadnought unleashes a Glacial Shockwave!"
          );
          world2.pendingEvents.push({
            type: "boss_pulse",
            x: ship.x,
            y: 2,
            z: ship.z,
            shipId: ship.id,
            amount: pulseDmg,
            text: pulseText.en,
            textI18n: pulseText
          });
          for (const other of world2.ships.values()) {
            if (other.kind !== "player" || !other.alive || other.inSafeHarbor) continue;
            if (Math.hypot(other.x - ship.x, other.z - ship.z) <= 165) {
              applyDirectDamage(world2, ship, other, pulseDmg, callbacks);
            }
          }
        }
      }
    }
    const input = ship.input;
    if (input.ammoType === "round" || input.ammoType === "chain" || input.ammoType === "fire") {
      ship.ammoType = input.ammoType;
    }
    if (input.sailLevelTarget !== void 0) {
      ship.sailLevel = input.sailLevelTarget;
      input.sailLevelTarget = void 0;
    }
    if (input.sailStepDelta !== 0) {
      ship.sailLevel = clampNumber(ship.sailLevel + input.sailStepDelta, 0, 2);
      input.sailStepDelta = 0;
    }
    if (input.useSkill) {
      activateSectSkill(world2, ship, callbacks);
      input.useSkill = false;
    }
    if (input.brace && ship.braceCooldown <= 0) {
      ship.braceCooldown = BRACE_COOLDOWN;
      ship.braceTimer = BRACE_DURATION;
      const officerBonuses = getCombinedOfficerBonuses(ship);
      const moraleHealMult = ship.crewFeastTimer > 0 ? 1.2 : 1;
      const officerBraceMult = 1 + officerBonuses.braceHealBonus;
      const cabinBraceMult = 1 + cabinBonuses.braceHealBonus;
      const heal = Math.round(
        ship.maxHp * BRACE_HEAL_RATIO * moraleHealMult * officerBraceMult * cabinBraceMult
      );
      ship.hp = Math.min(ship.maxHp, ship.hp + heal);
      world2.pendingEvents.push({
        type: "brace",
        x: ship.x,
        y: 2,
        z: ship.z,
        shipId: ship.id,
        amount: heal
      });
    }
    input.brace = false;
    if (input.firePort) {
      fireBroadside(world2, ship, "port");
      input.firePort = false;
    }
    if (input.fireStarboard) {
      fireBroadside(world2, ship, "starboard");
      input.fireStarboard = false;
    }
    if (input.fireAuto) {
      const side = chooseAutoSide(world2, ship);
      fireBroadside(world2, ship, side);
      input.fireAuto = false;
    }
    if (input.fireLongShot) {
      fireLongShot(world2, ship, callbacks);
      input.fireLongShot = false;
    }
    if (input.boardNearest) {
      attemptBoarding(world2, ship, callbacks);
      input.boardNearest = false;
    }
    const baseWindMult = ship.windBuffTimer > 0 ? 1.65 : computeWindMultiplier(ship.heading, world2.windAngle);
    const windMult = clampNumber(baseWindMult + weatherWindDelta, 0.35, 1.85);
    ship.windMult = windMult;
    const classDef = SHIP_CLASSES[ship.shipClass];
    const baseMax = classDef.baseSpeed + (ship.sailUpgrade - 1) * SPEED_PER_SAIL_LVL;
    const throttle = SAIL_THROTTLE[ship.sailLevel];
    const formationMod = getFormationModifiers(ship.formation);
    const moraleSpeedMult = ship.crewFeastTimer > 0 ? 1.12 : 1;
    const officerSpeedMult = 1 + getCombinedOfficerBonuses(ship).speedBonus;
    const figureheadSpeedMult = 1 + (activeFigurehead?.speedBonus ?? 0);
    const cabinSpeedMult = 1 + cabinBonuses.speedBonus;
    const escortSpeedMult = 1 + getCombinedEscortBonuses(ship.escorts).speedBonus;
    const marqueSpeedMult = 1 + (getMarqueBonuses(ship)?.speedBonus ?? 0);
    const sailCrippleMult = ship.sailCrippleTimer > 0 ? CHAIN_SHOT_SLOW_MULT : 1;
    const supplySpeedMult = ship.kind !== "player" ? 1 : ship.supplies <= 0 ? 0.78 : supplyRatio < 0.25 ? 0.9 : supplyRatio >= 0.6 ? 1.05 : 1;
    const targetSpeed = baseMax * throttle * windMult * sailorSpeedMultiplier(ship) * formationMod.speedMult * moraleSpeedMult * officerSpeedMult * figureheadSpeedMult * cabinSpeedMult * escortSpeedMult * marqueSpeedMult * sailCrippleMult * supplySpeedMult;
    const accelRate = targetSpeed > ship.speed ? 1.15 : 1.45;
    ship.speed += (targetSpeed - ship.speed) * (1 - Math.exp(-accelRate * clampedDt));
    const baseTurn = ship.sailLevel === 0 ? TURN_RATE_FURLED : ship.sailLevel === 1 ? TURN_RATE_BATTLE : TURN_RATE_FULL;
    const figureheadTurnMult = 1 + (activeFigurehead?.turnBonus ?? 0);
    const maxTurn = Math.max(0.45, (baseTurn + classDef.turnBonus) * figureheadTurnMult);
    const targetTurnVel = clampNumber(input.rudder, -1, 1) * maxTurn;
    ship.turnVel += (targetTurnVel - ship.turnVel) * (1 - Math.exp(-5 * clampedDt));
    ship.heading = normalizeAngle(ship.heading + ship.turnVel * clampedDt);
    const fwd = forwardVector(ship.heading);
    ship.x += fwd.x * ship.speed * clampedDt;
    ship.z += fwd.z * ship.speed * clampedDt;
    for (const w of world2.whirlpools) {
      const dx = w.x - ship.x;
      const dz = w.z - ship.z;
      const dist = Math.hypot(dx, dz);
      if (dist < w.radius) {
        const t = 1 - dist / w.radius;
        const rx = dist > 1e-3 ? dx / dist : 1;
        const rz = dist > 1e-3 ? dz / dist : 0;
        const tx = -rz;
        const tz = rx;
        const pull = w.strength * (0.35 + 0.65 * t) * clampedDt;
        ship.x += (rx * 0.42 + tx * 0.92) * pull;
        ship.z += (rz * 0.42 + tz * 0.92) * pull;
        ship.heading = normalizeAngle(ship.heading + 0.55 * t * clampedDt);
        if (dist < w.radius * 0.55 && !ship.inSafeHarbor) {
          ship.hp = Math.max(0, ship.hp - 3.5 * clampedDt);
          if (ship.hp <= 0) {
            handleShipSunk(world2, null, ship, callbacks);
            break;
          }
        }
      }
    }
    if (!ship.alive) continue;
    const windRel = normalizeAngle(world2.windAngle - ship.heading);
    const targetHeel = ship.turnVel * -0.14 + Math.sin(windRel) * 0.08 * throttle;
    ship.heel += (targetHeel - ship.heel) * (1 - Math.exp(-4.5 * clampedDt));
    const landHit = resolveLandCollision(ship.x, ship.z, COAST_COLLISION_RADIUS);
    if (landHit.collided) {
      ship.x = landHit.x;
      ship.z = landHit.z;
      ship.speed *= 0.82;
    }
    for (const port2 of world2.ports) {
      const dx = ship.x - port2.x;
      const dz = ship.z - port2.z;
      const dist = Math.hypot(dx, dz);
      const minDist = port2.radius + SHIP_RADIUS;
      if (dist < minDist) {
        const nx = dist > 1e-3 ? dx / dist : 1;
        const nz = dist > 1e-3 ? dz / dist : 0;
        ship.x = port2.x + nx * minDist;
        ship.z = port2.z + nz * minDist;
        ship.speed *= 0.65;
      }
    }
    if (ship.x > WORLD_CLAMP_X || ship.x < -WORLD_CLAMP_X || ship.z > WORLD_CLAMP_Z || ship.z < -WORLD_CLAMP_Z) {
      ship.x = clampNumber(ship.x, -WORLD_CLAMP_X, WORLD_CLAMP_X);
      ship.z = clampNumber(ship.z, -WORLD_CLAMP_Z, WORLD_CLAMP_Z);
      ship.speed *= 0.8;
    }
    if (ship.kind === "player") {
      for (const port2 of world2.ports) {
        if (!port2.isDiscoveryOnly || ship.discoveries.includes(port2.id)) continue;
        const dx = ship.x - port2.x;
        const dz = ship.z - port2.z;
        if (dx * dx + dz * dz <= port2.harborRadius * port2.harborRadius) {
          ship.discoveries.push(port2.id);
          const rewardGold = port2.discoveryGold ?? 100;
          const rewardRenown = port2.discoveryRenown ?? 30;
          ship.treasuryGold += rewardGold;
          ship.notoriety += rewardRenown;
          if (ship.activeQuestId) {
            const quest = QUEST_BY_ID[ship.activeQuestId];
            if (quest && quest.kind === "discovery" && quest.targetPortId === port2.id) {
              ship.questProgress = 1;
            }
          }
          const discoveryText = port2.discoveryText ?? trilingual(
            `\u767C\u73FE\u842C\u6D0B\u79D8\u5883\u3010${port2.name["zh-TW"]}\u3011\uFF01\u8CDE\u9280 ${rewardGold} \u5169\u3001\u8072\u671B +${rewardRenown}`,
            `\u53D1\u73B0\u4E07\u6D0B\u79D8\u5883\u3010${port2.name["zh-CN"]}\u3011\uFF01\u8D4F\u94F6 ${rewardGold} \u4E24\u3001\u58F0\u671B +${rewardRenown}`,
            `Discovered ${port2.name.en}! +${rewardGold} taels, +${rewardRenown} Renown`
          );
          world2.pendingEvents.push({
            type: "discovery",
            x: ship.x,
            y: 5,
            z: ship.z,
            shipId: ship.id,
            portId: port2.id,
            amount: rewardGold,
            text: discoveryText.en,
            textI18n: discoveryText
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
      }
      for (const w of SEA_WONDERS) {
        if (ship.discoveries.includes(w.id)) continue;
        if (Math.hypot(ship.x - w.x, ship.z - w.z) <= w.discoveryRadius) {
          ship.discoveries.push(w.id);
          ship.treasuryGold += w.rewardSilver;
          ship.notoriety += w.rewardNotoriety;
          if (w.rewardDemonCores) {
            ship.demonCores += w.rewardDemonCores;
          }
          const allWondersCharted = SEA_WONDERS.every((item) => ship.discoveries.includes(item.id));
          let totalSilver = w.rewardSilver;
          if (allWondersCharted) {
            ship.treasuryGold += 400;
            ship.notoriety += 60;
            totalSilver += 400;
          }
          const coreNoteTw = w.rewardDemonCores ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${w.rewardDemonCores}` : "";
          const coreNoteCn = w.rewardDemonCores ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${w.rewardDemonCores}` : "";
          const coreNoteEn = w.rewardDemonCores ? `, +${w.rewardDemonCores} Demon Core` : "";
          const wonderText = allWondersCharted ? trilingual(
            `\u767C\u73FE\u842C\u6D0B\u5947\u89C0\u3010${w.name["zh-TW"]}\u3011\uFF01\u8CDE\u9280 ${w.rewardSilver} \u5169\u3001\u8072\u671B +${w.rewardNotoriety}${coreNoteTw}\uFF01\u2605\u5168\u516B\u5927\u5947\u89C0\u5236\u9738\uFF01\u5927\u822A\u6D77\u5BB6\u52A0\u8D08 400 \u5169\u8207\u8072\u671B +60\uFF01`,
            `\u53D1\u73B0\u4E07\u6D0B\u5947\u89C2\u3010${w.name["zh-CN"]}\u3011\uFF01\u8D4F\u94F6 ${w.rewardSilver} \u4E24\u3001\u58F0\u671B +${w.rewardNotoriety}${coreNoteCn}\uFF01\u2605\u5168\u516B\u5927\u5947\u89C2\u5236\u9738\uFF01\u5927\u822A\u6D77\u5BB6\u52A0\u8D60 400 \u4E24\u4E0E\u58F0\u671B +60\uFF01`,
            `Discovered Sea Wonder: ${w.name.en}! +${w.rewardSilver} taels, +${w.rewardNotoriety} Renown${coreNoteEn}! \u2605 All 8 Wonders Charted! Grand Explorer Bonus: +400 taels & +60 Renown!`
          ) : trilingual(
            `\u767C\u73FE\u842C\u6D0B\u5947\u89C0\u3010${w.name["zh-TW"]}\u3011\uFF01\u8CDE\u9280 ${w.rewardSilver} \u5169\u3001\u8072\u671B +${w.rewardNotoriety}${coreNoteTw}`,
            `\u53D1\u73B0\u4E07\u6D0B\u5947\u89C2\u3010${w.name["zh-CN"]}\u3011\uFF01\u8D4F\u94F6 ${w.rewardSilver} \u4E24\u3001\u58F0\u671B +${w.rewardNotoriety}${coreNoteCn}`,
            `Discovered Sea Wonder: ${w.name.en}! +${w.rewardSilver} taels, +${w.rewardNotoriety} Renown${coreNoteEn}`
          );
          world2.pendingEvents.push({
            type: "wonder_discovered",
            x: w.x,
            y: 5,
            z: w.z,
            shipId: ship.id,
            wonderId: w.id,
            amount: totalSilver,
            text: wonderText.en,
            textI18n: wonderText
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
      }
      if (ship.activeTreasureMap) {
        const m = ship.activeTreasureMap;
        if (Math.hypot(ship.x - m.x, ship.z - m.z) <= 145) {
          const finalSilver = Math.round(m.rewardSilver * plunderMultiplier(ship));
          ship.treasuryGold += finalSilver;
          ship.notoriety += m.rewardNotoriety;
          if (m.rewardDemonCores > 0) {
            ship.demonCores += m.rewardDemonCores;
          }
          ship.treasuresFound += 1;
          ship.activeTreasureMap = null;
          const coreTw = m.rewardDemonCores > 0 ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${m.rewardDemonCores}` : "";
          const coreCn = m.rewardDemonCores > 0 ? `\u3001\u5BD2\u5317\u5996\u6838 \xD7${m.rewardDemonCores}` : "";
          const coreEn = m.rewardDemonCores > 0 ? `, +${m.rewardDemonCores} Demon Core${m.rewardDemonCores > 1 ? "s" : ""}` : "";
          const treasureText = trilingual(
            `\u{1F48E} \u6210\u529F\u6253\u6488\u50B3\u5947\u6C89\u5BF6\u3010${m.name["zh-TW"]}\u3011\uFF01\u7372\u5F97 ${finalSilver} \u5169\u3001\u8072\u671B +${m.rewardNotoriety}${coreTw}\uFF01`,
            `\u{1F48E} \u6210\u529F\u6253\u635E\u4F20\u5947\u6C89\u5B9D\u3010${m.name["zh-CN"]}\u3011\uFF01\u83B7\u5F97 ${finalSilver} \u4E24\u3001\u58F0\u671B +${m.rewardNotoriety}${coreCn}\uFF01`,
            `\u{1F48E} Salvaged Legendary Treasure: ${m.name.en}! +${finalSilver} taels, +${m.rewardNotoriety} Renown${coreEn}!`
          );
          world2.pendingEvents.push({
            type: "treasure_found",
            x: m.x,
            y: 5,
            z: m.z,
            shipId: ship.id,
            amount: finalSilver,
            text: treasureText.en,
            textI18n: treasureText
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
      }
    }
    ship.inSafeHarbor = isInsideSafeHarbor(ship.x, ship.z, world2.ports);
    const dockPort = findNearestDockablePort(ship.x, ship.z, world2.ports);
    ship.dockedPortId = dockPort?.id ?? null;
    if (ship.inSafeHarbor) {
      ship.burnTimer = 0;
      const hostileToDock = Boolean(dockPort && (ship.hostilePorts[dockPort.id] ?? 0) > 0);
      if (ship.hp < ship.maxHp && !hostileToDock) {
        if (ship.kind === "player" && dockPort && dockPort.isSafeHarbor && (world2.portForts.get(dockPort.id)?.occupiedByShipId === ship.id || getKingdomRank(ship.kingdomRep[dockPort.kingdom] ?? 0).freeRepair || (ship.portInvestments[dockPort.id] ?? 0) >= MAX_PORT_INVEST_LEVEL)) {
          ship.hp = ship.maxHp;
        } else {
          ship.hp = Math.min(ship.maxHp, ship.hp + HARBOR_REPAIR_RATE * clampedDt);
        }
      }
      if (ship.kind === "player" && ship.cargoGold > 0) {
        const banked = Math.floor(ship.cargoGold);
        if (banked > 0) {
          const notorietyGain = Math.max(1, Math.floor(banked / 2));
          ship.cargoGold = 0;
          ship.treasuryGold += banked;
          ship.notoriety += notorietyGain;
          const bankMsg = dockPort ? trilingual(
            `\u65BC\u3010${dockPort.name["zh-TW"]}\u3011\u7D50\u7B97\u6253\u6488\u9280 ${banked} \u5169\uFF08\u8072\u671B +${notorietyGain}\uFF09`,
            `\u4E8E\u3010${dockPort.name["zh-CN"]}\u3011\u7ED3\u7B97\u6253\u635E\u94F6 ${banked} \u4E24\uFF08\u58F0\u671B +${notorietyGain}\uFF09`,
            `Banked ${banked} taels at ${dockPort.name.en} (+${notorietyGain} Renown)`
          ) : trilingual(
            `\u7D50\u7B97\u6253\u6488\u9280 ${banked} \u5169\uFF08\u8072\u671B +${notorietyGain}\uFF09`,
            `\u7ED3\u7B97\u6253\u635E\u94F6 ${banked} \u4E24\uFF08\u58F0\u671B +${notorietyGain}\uFF09`,
            `Banked ${banked} taels (+${notorietyGain} Renown)`
          );
          world2.pendingEvents.push({
            type: "bank",
            x: ship.x,
            y: 4,
            z: ship.z,
            shipId: ship.id,
            portId: dockPort?.id,
            amount: banked,
            text: bankMsg.en,
            textI18n: bankMsg
          });
          callbacks.onCargoBanked?.(ship, banked, notorietyGain);
        }
      }
    }
    if (ship.kind === "player" && !ship.inSafeHarbor && ship.escorts.length > 0) {
      while (ship.escortCooldowns.length < ship.escorts.length) {
        ship.escortCooldowns.push(0);
      }
      if (ship.escortCooldowns.length > ship.escorts.length) {
        ship.escortCooldowns.length = ship.escorts.length;
      }
      const star = starboardVector(ship.heading);
      const fwdEsc = forwardVector(ship.heading);
      for (let ei = 0; ei < ship.escorts.length; ei++) {
        ship.escortCooldowns[ei] = Math.max(0, ship.escortCooldowns[ei] - clampedDt);
        if (ship.escortCooldowns[ei] > 0) continue;
        const escortDef = ESCORT_DEFS[ship.escorts[ei]];
        if (!escortDef) continue;
        const engageRange = escortDef.range ?? 165;
        let nearestHostile = null;
        let bestDistSq = engageRange * engageRange;
        for (const other of world2.ships.values()) {
          if (!other.alive || other.inSafeHarbor) continue;
          if (other.kind !== "pirate" && other.kind !== "demon") continue;
          const dx = other.x - ship.x;
          const dz = other.z - ship.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            nearestHostile = other;
          }
        }
        if (nearestHostile) {
          ship.escortCooldowns[ei] = escortDef.fireInterval;
          const lateralOffset = ei === 0 ? -14 : ei === 1 ? 14 : 0;
          const rearOffset = ei === 2 ? 20 : 10;
          const ex = ship.x + star.x * lateralOffset - fwdEsc.x * rearOffset;
          const ez = ship.z + star.z * lateralOffset - fwdEsc.z * rearOffset;
          const dx = nearestHostile.x - ex;
          const dz = nearestHostile.z - ez;
          const dist = Math.max(1, Math.hypot(dx, dz));
          const escortBallSpeed = 115;
          const flightTime = dist / escortBallSpeed;
          const escortVy = Math.max(5, 0.5 * BALL_GRAVITY * flightTime);
          const projAmmoType = escortDef.inflictsBurnSec && escortDef.inflictsBurnSec > 0 ? "fire" : void 0;
          world2.projectiles.push({
            id: world2.nextProjectileId++,
            ownerId: ship.id,
            x: ex,
            y: 2.8,
            z: ez,
            vx: dx / dist * escortBallSpeed,
            vy: escortVy,
            vz: dz / dist * escortBallSpeed,
            damage: Math.round(
              escortDef.cannonDmg * (1 + getCombinedOfficerBonuses(ship).cannonDmgBonus + (activeFigurehead?.cannonDmgBonus ?? 0)) * getFormationModifiers(ship.formation).dmgMult
            ),
            life: Math.max(2.2, engageRange / escortBallSpeed + 0.45),
            ammoType: projAmmoType
          });
          world2.pendingEvents.push({
            type: "fire",
            x: ex,
            y: 2.8,
            z: ez,
            shipId: ship.id,
            side: lateralOffset < 0 ? "port" : "starboard"
          });
        }
      }
    }
    if (ship.kind === "player") {
      for (let i = world2.chests.length - 1; i >= 0; i--) {
        const c = world2.chests[i];
        const dx = ship.x - c.x;
        const dz = ship.z - c.z;
        if (dx * dx + dz * dz <= CHEST_PICKUP_RADIUS * CHEST_PICKUP_RADIUS) {
          const officerPlunder = getCombinedOfficerBonuses(ship).plunderBonus;
          const figureheadPlunder = activeFigurehead?.plunderBonus ?? 0;
          const cabinPlunder = cabinBonuses.plunderBonus;
          const marquePlunder = getMarqueBonuses(ship)?.plunderBonus ?? 0;
          const gainedGold = c.isPlunder ? c.gold : c.isRelic ? Math.round(
            c.gold * (1 + officerPlunder + figureheadPlunder + cabinPlunder + marquePlunder)
          ) : Math.round(c.gold * plunderMultiplier(ship));
          ship.cargoGold += gainedGold;
          if (c.isRelic) {
            ship.notoriety += 15;
            ship.hp = Math.min(ship.maxHp, ship.hp + 35);
            ship.supplies = Math.min(ship.maxSupplies, ship.supplies + 15);
            ship.windBuffTimer = Math.max(ship.windBuffTimer, 12);
            callbacks.onCaptainStateChanged?.(ship);
          }
          if (c.isDemonCore) {
            ship.demonCores += 1;
            callbacks.onCaptainStateChanged?.(ship);
          }
          if (c.goodId && TRADE_GOODS[c.goodId] && cargoUsedCount(ship.cargoItems) < ship.cargoCap) {
            ship.cargoItems[c.goodId] = (ship.cargoItems[c.goodId] ?? 0) + 1;
          }
          world2.chests.splice(i, 1);
          const pickupText = c.isRelic ? trilingual(
            `\u767C\u73FE\u842C\u6D0B\u79D8\u5BF6\uFF01\u7372\u5F97 ${gainedGold} \u5169\u3001\u8239\u9AD4\u4FEE\u88DC\u8207\u9806\u98A8\u52A0\u8B77\uFF01`,
            `\u53D1\u73B0\u4E07\u6D0B\u79D8\u5B9D\uFF01\u83B7\u5F97 ${gainedGold} \u4E24\u3001\u8239\u4F53\u4FEE\u8865\u4E0E\u987A\u98CE\u52A0\u62A4\uFF01`,
            `Discovered Myriad Sea Relic! +${gainedGold} taels, hull repaired & tailwind blessing!`
          ) : c.isDemonCore ? trilingual(
            `\u6253\u6488\u3010\u5BD2\u5317\u5996\u6838\u3011\xD71 \u8207\u6230\u5229\u54C1 ${gainedGold} \u5169\uFF01`,
            `\u6253\u635E\u3010\u5BD2\u5317\u5996\u6838\u3011\xD71 \u4E0E\u6218\u5229\u54C1 ${gainedGold} \u4E24\uFF01`,
            `Recovered Northern Demon Core & ${gainedGold} taels plunder!`
          ) : c.isPlunder ? trilingual(
            `\u6253\u6488\u6230\u5229\u54C1 +${gainedGold} \u5169`,
            `\u6253\u635E\u6218\u5229\u54C1 +${gainedGold} \u4E24`,
            `+${gainedGold} taels plunder salvage`
          ) : trilingual(
            `\u62FE\u7372\u6F02\u6D41\u5BF6\u7BB1 +${gainedGold} \u5169`,
            `\u62FE\u83B7\u6F02\u6D41\u5B9D\u7BB1 +${gainedGold} \u4E24`,
            `+${gainedGold} taels salvage`
          );
          world2.pendingEvents.push({
            type: "pickup",
            x: c.x,
            y: 1.5,
            z: c.z,
            shipId: ship.id,
            amount: gainedGold,
            text: pickupText.en,
            textI18n: pickupText
          });
        }
      }
      if (world2.seaEncounter) {
        const enc = world2.seaEncounter;
        const dx = ship.x - enc.x;
        const dz = ship.z - enc.z;
        if (dx * dx + dz * dz <= 135 * 135) {
          ship.treasuryGold += enc.rewardGold;
          ship.kingdomRep[enc.kingdom] = (ship.kingdomRep[enc.kingdom] ?? 0) + enc.rewardRep;
          ship.notoriety += 12;
          ship.hp = Math.min(ship.maxHp, ship.hp + 40);
          const clearText = trilingual(
            `${ship.name} \u5B8C\u6210\u4E86\u6D77\u57DF\u5947\u9047\uFF01\u7372\u5F97\u8CDE\u9280 ${enc.rewardGold} \u5169\u3001\u52E2\u529B\u8072\u671B +${enc.rewardRep} \u8207\u8239\u9AD4\u4FEE\u88DC\uFF01`,
            `${ship.name} \u5B8C\u6210\u4E86\u6D77\u57DF\u5947\u9047\uFF01\u83B7\u5F97\u8D4F\u94F6 ${enc.rewardGold} \u4E24\u3001\u52BF\u529B\u58F0\u671B +${enc.rewardRep} \u4E0E\u8239\u4F53\u4FEE\u8865\uFF01`,
            `${ship.name} cleared the sea encounter! +${enc.rewardGold} taels, +${enc.rewardRep} Kingdom Rep & hull repair!`
          );
          world2.pendingEvents.push({
            type: "encounter_clear",
            x: enc.x,
            y: 3,
            z: enc.z,
            shipId: ship.id,
            amount: enc.rewardGold,
            text: clearText.en,
            textI18n: clearText
          });
          world2.seaEncounter = null;
          world2.seaEncounterTimer = 35;
          callbacks.onCaptainStateChanged?.(ship);
        }
      }
    }
  }
  const regularChests = world2.chests.filter((c) => !c.isPlunder).length;
  const relicChests = world2.chests.filter((c) => !c.isPlunder && c.isRelic).length;
  if (relicChests < MIN_RELIC_CHESTS && regularChests < MAX_FLOTSAM_CHESTS) {
    spawnRelicChest(world2);
  } else if (regularChests < MAX_FLOTSAM_CHESTS) {
    spawnFlotsamChest(world2);
  }
  const aliveShips = Array.from(world2.ships.values()).filter((s) => s.alive);
  for (let i = 0; i < aliveShips.length; i++) {
    for (let j = i + 1; j < aliveShips.length; j++) {
      const a = aliveShips[i];
      const b = aliveShips[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const minD = SHIP_RADIUS * 1.9;
      if (d > 1e-3 && d < minD) {
        const push = (minD - d) * 0.5;
        const nx = dx / d;
        const nz = dz / d;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;
        const hitA = resolveLandCollision(a.x, a.z, COAST_COLLISION_RADIUS);
        if (hitA.collided) {
          a.x = hitA.x;
          a.z = hitA.z;
        }
        const hitB = resolveLandCollision(b.x, b.z, COAST_COLLISION_RADIUS);
        if (hitB.collided) {
          b.x = hitB.x;
          b.z = hitB.z;
        }
      }
    }
  }
  for (const fort of world2.portForts.values()) {
    const port2 = world2.ports.find((p) => p.id === fort.portId);
    if (!port2) continue;
    if (fort.occupyRemainingSec > 0) {
      fort.occupyRemainingSec = Math.max(0, fort.occupyRemainingSec - clampedDt);
      if (fort.occupyRemainingSec <= 0) {
        fort.occupiedByShipId = null;
        fort.occupiedByName = null;
        fort.fortHp = fort.maxFortHp;
      }
    } else if (fort.fortHp < fort.maxFortHp) {
      fort.fortHp = Math.min(fort.maxFortHp, fort.fortHp + 4 * clampedDt);
    }
    fort.batteryCd = Math.max(0, fort.batteryCd - clampedDt);
    if (fort.batteryCd <= 0) {
      let batteryTarget = null;
      let bestDistSq = PORT_BATTERY_RANGE * PORT_BATTERY_RANGE;
      for (const s of world2.ships.values()) {
        if (!s.alive) continue;
        if (fort.occupiedByShipId === s.id) continue;
        const isHostile = (s.hostilePorts[port2.id] ?? 0) > 0 || (s.portAffinity[port2.id] ?? 0) <= -35;
        if (!isHostile) continue;
        const dx = s.x - port2.x;
        const dz = s.z - port2.z;
        const dSq = dx * dx + dz * dz;
        if (dSq <= bestDistSq) {
          bestDistSq = dSq;
          batteryTarget = s;
        }
      }
      if (!batteryTarget) {
        bestDistSq = PORT_BATTERY_RANGE * PORT_BATTERY_RANGE;
        for (const s of world2.ships.values()) {
          if (!s.alive) continue;
          if (s.kind !== "pirate" && s.kind !== "demon") continue;
          const dx = s.x - port2.x;
          const dz = s.z - port2.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            batteryTarget = s;
          }
        }
      }
      if (batteryTarget) {
        fort.batteryCd = 3.2;
        const dx = batteryTarget.x - port2.x;
        const dz = batteryTarget.z - port2.z;
        const dist = Math.max(1, Math.hypot(dx, dz));
        const shellSpeed = 280;
        const tFlight = clampNumber(dist / shellSpeed, 0.25, 2);
        const startY = Math.max(8, port2.height * 0.65);
        const vy = (3 - startY + 0.5 * BALL_GRAVITY * tFlight * tFlight) / tFlight;
        const ttl = 2.2;
        world2.projectiles.push({
          id: world2.nextProjectileId++,
          ownerId: `port:${port2.id}`,
          x: port2.x + dx / dist * Math.min(port2.radius * 0.5, dist * 0.25),
          y: startY,
          z: port2.z + dz / dist * Math.min(port2.radius * 0.5, dist * 0.25),
          vx: dx / dist * shellSpeed,
          vy,
          vz: dz / dist * shellSpeed,
          damage: 22,
          life: ttl,
          maxLife: ttl,
          ammoType: "fire",
          isHighArc: true,
          fromPortId: port2.id,
          arcProgress: 0
        });
        const salvoText = trilingual(
          `\u{1F525} \u3010${port2.name["zh-TW"]}\u3011\u5CB8\u9632\u8981\u585E\u7832\u53F0\u958B\u706B\u8FCE\u64CA ${batteryTarget.name}\uFF01`,
          `\u{1F525} \u3010${port2.name["zh-CN"]}\u3011\u5CB8\u9632\u8981\u585E\u70AE\u53F0\u5F00\u706B\u8FCE\u51FB ${batteryTarget.name}\uFF01`,
          `\u{1F525} ${port2.name.en} shore battery fires a defense salvo at ${batteryTarget.name}!`
        );
        world2.pendingEvents.push({
          type: "fort_salvo",
          x: port2.x,
          y: startY,
          z: port2.z,
          portId: port2.id,
          targetId: batteryTarget.id,
          targetX: batteryTarget.x,
          targetZ: batteryTarget.z,
          amount: 22,
          text: salvoText.en,
          textI18n: salvoText
        });
      }
    }
  }
  for (let i = world2.projectiles.length - 1; i >= 0; i--) {
    const p = world2.projectiles[i];
    const prevX = p.x;
    const prevZ = p.z;
    p.life -= clampedDt;
    if (p.isHighArc) {
      const maxLife = p.maxLife ?? 2.2;
      p.arcProgress = clampNumber(1 - p.life / maxLife, 0, 1);
    }
    p.vy -= BALL_GRAVITY * clampedDt;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.z += p.vz * clampedDt;
    let hitSomething = false;
    if (p.targetPortId) {
      const targetPort = world2.ports.find((pt) => pt.id === p.targetPortId);
      if (targetPort && distSqPointToSegment2D(targetPort.x, targetPort.z, prevX, prevZ, p.x, p.z) <= 85 * 85) {
        hitSomething = true;
        const attacker = world2.ships.get(p.ownerId) ?? null;
        if (attacker) {
          damagePortFort(world2, p.targetPortId, attacker, p.damage * 1.4, callbacks);
        }
      }
    }
    if (!hitSomething) {
      for (const port2 of world2.ports) {
        if (p.fromPortId === port2.id || p.targetPortId === port2.id) continue;
        const dx = p.x - port2.x;
        const dz = p.z - port2.z;
        if (dx * dx + dz * dz < port2.radius * port2.radius && p.y < port2.height) {
          hitSomething = true;
          world2.pendingEvents.push({ type: "splash", x: p.x, y: Math.max(0.5, p.y), z: p.z });
          break;
        }
      }
    }
    if (!hitSomething && p.y <= 9.5 && p.y >= -1) {
      const hitRadiusSq = SHIP_HIT_RADIUS * SHIP_HIT_RADIUS;
      for (const ship of world2.ships.values()) {
        if (!ship.alive || ship.id === p.ownerId) continue;
        if (distSqPointToSegment2D(ship.x, ship.z, prevX, prevZ, p.x, p.z) <= hitRadiusSq) {
          hitSomething = true;
          const bypassSafeHarbor = Boolean(
            p.fromPortId && ((ship.hostilePorts[p.fromPortId] ?? 0) > 0 || (ship.portAffinity[p.fromPortId] ?? 0) <= -35 && world2.portForts.get(p.fromPortId)?.occupiedByShipId !== ship.id || ship.kind === "pirate" || ship.kind === "demon")
          );
          if (ship.inSafeHarbor && !bypassSafeHarbor) {
            world2.pendingEvents.push({ type: "splash", x: p.x, y: Math.max(0.8, p.y), z: p.z });
            break;
          }
          const attacker = world2.ships.get(p.ownerId) ?? null;
          const attackerOfficerBonuses = attacker ? getCombinedOfficerBonuses(attacker) : null;
          const attackerFigurehead = attacker ? getActiveFigurehead(attacker) : null;
          const attackerMarqueBossBonus = attacker ? getMarqueBonuses(attacker)?.longShotBossBonus ?? 0 : 0;
          const totalBossBonus = (attackerOfficerBonuses?.bossDmgBonus ?? 0) + (attackerFigurehead?.bossDmgBonus ?? 0) + attackerMarqueBossBonus;
          const bossMult = (ship.isBoss || ship.kind === "demon") && totalBossBonus > 0 ? 1 + totalBossBonus : 1;
          const totalRed = damageReductionForShip(ship);
          const finalDmg = Math.max(1, Math.round(p.damage * bossMult * (1 - totalRed)));
          ship.hp = Math.max(0, ship.hp - finalDmg);
          ship.lastAttackerId = p.ownerId;
          if (p.ammoType === "chain") {
            ship.sailCrippleTimer = Math.max(ship.sailCrippleTimer, CHAIN_SHOT_CRIPPLE_SEC);
          } else if (p.ammoType === "fire") {
            ship.burnTimer = Math.max(ship.burnTimer, FIRE_SHOT_BURN_SEC);
          }
          if (ship.isSeaSerpent && attacker) {
            world2.serpentDamageByShip[attacker.id] = (world2.serpentDamageByShip[attacker.id] ?? 0) + finalDmg;
          } else if (ship.isBoss && attacker) {
            world2.bossDamageByShip[attacker.id] = (world2.bossDamageByShip[attacker.id] ?? 0) + finalDmg;
          }
          world2.pendingEvents.push({
            type: "hit",
            x: p.x,
            y: Math.max(1.8, p.y),
            z: p.z,
            shipId: p.ownerId,
            targetId: ship.id,
            amount: finalDmg
          });
          if (ship.hp <= 0) {
            handleShipSunk(world2, attacker, ship, callbacks);
          }
          break;
        }
      }
    }
    if (!hitSomething && (p.y <= 0 || p.life <= 0)) {
      hitSomething = true;
      world2.pendingEvents.push({ type: "splash", x: p.x, y: 0.2, z: p.z });
    }
    if (hitSomething) {
      world2.projectiles.splice(i, 1);
    }
  }
  return world2.pendingEvents.splice(0, world2.pendingEvents.length);
}
function serializeWorld(world2, events) {
  let onlineCaptains = 0;
  const ships = Array.from(world2.ships.values()).map((s) => {
    if (s.kind === "player") onlineCaptains += 1;
    return {
      id: s.id,
      uid: s.uid,
      name: s.name,
      kind: s.kind,
      shipClass: s.shipClass,
      kingdom: s.kingdom,
      color: s.color,
      x: Math.round(s.x * 100) / 100,
      z: Math.round(s.z * 100) / 100,
      heading: Math.round(s.heading * 1e3) / 1e3,
      speed: Math.round(s.speed * 10) / 10,
      heel: Math.round(s.heel * 1e3) / 1e3,
      sailLevel: s.sailLevel,
      hp: Math.round(s.hp),
      maxHp: s.maxHp,
      cargoGold: s.cargoGold,
      treasuryGold: s.treasuryGold,
      cargoItems: { ...s.cargoItems },
      cargoUsed: cargoUsedCount(s.cargoItems),
      cargoCap: s.cargoCap,
      crew: [...s.crew],
      crewCap: s.crewCap,
      recruitedOfficers: [...s.recruitedOfficers],
      activeOfficerId: s.activeOfficerId,
      officerDeck: { ...s.officerDeck },
      officerStars: { ...s.officerStars },
      officerBonds: { ...s.officerBonds },
      ownedFigureheads: [...s.ownedFigureheads],
      activeFigureheadId: s.activeFigureheadId,
      shipCabins: [...s.shipCabins],
      cabinOfficers: [...s.cabinOfficers],
      sectSkill: s.sectSkill,
      learnedSkills: [...s.learnedSkills],
      skillCooldown: Math.round(s.skillCooldown * 100) / 100,
      windBuffTimer: Math.round(s.windBuffTimer * 100) / 100,
      crewFeastTimer: Number(s.crewFeastTimer.toFixed(1)),
      notoriety: s.notoriety,
      shipsSunk: s.shipsSunk,
      hullUpgrade: s.hullUpgrade,
      cannonUpgrade: s.cannonUpgrade,
      sailUpgrade: s.sailUpgrade,
      portCooldown: Math.round(s.portCooldown * 100) / 100,
      starboardCooldown: Math.round(s.starboardCooldown * 100) / 100,
      longShotCd: Math.round(s.longShotCd * 100) / 100,
      boardingCd: Math.round(s.boardingCd * 100) / 100,
      hostilePorts: Object.fromEntries(
        Object.entries(s.hostilePorts).map(([pid, sec]) => [pid, Math.round(sec * 10) / 10])
      ),
      braceCooldown: Math.round(s.braceCooldown * 100) / 100,
      braceTimer: Math.round(s.braceTimer * 100) / 100,
      ammoType: s.ammoType,
      burnTimer: Number(s.burnTimer.toFixed(1)),
      sailCrippleTimer: Number(s.sailCrippleTimer.toFixed(1)),
      inSafeHarbor: s.inSafeHarbor,
      dockedPortId: s.dockedPortId,
      discoveries: [...s.discoveries],
      activeQuestId: s.activeQuestId,
      questProgress: s.questProgress,
      completedQuests: [...s.completedQuests],
      visitedEvents: [...s.visitedEvents],
      demonCores: s.demonCores,
      alive: s.alive,
      respawnTimer: Math.round(s.respawnTimer * 10) / 10,
      windMult: Math.round(s.windMult * 100) / 100,
      isBoss: !!s.isBoss,
      isSeaSerpent: !!s.isSeaSerpent,
      ...s.wantedBountyId ? { wantedBountyId: s.wantedBountyId } : {},
      escorts: [...s.escorts],
      formation: s.formation,
      kingdomRep: { ...s.kingdomRep },
      portAffinity: { ...s.portAffinity },
      sectAffinity: { ...s.sectAffinity },
      kingdomAffinity: { ...s.kingdomAffinity },
      storyProgress: { ...s.storyProgress },
      portInvestments: { ...s.portInvestments },
      activeTreasureMap: s.activeTreasureMap ? { ...s.activeTreasureMap } : null,
      treasuresFound: s.treasuresFound,
      activeTradeRoutes: s.activeTradeRoutes.map((r) => ({
        routeId: r.routeId,
        officerId: r.officerId,
        remainingSec: Math.round(r.remainingSec * 10) / 10,
        totalSec: r.totalSec,
        expectedSilver: r.expectedSilver
      })),
      convoysCompleted: s.convoysCompleted,
      claimedTitles: [...s.claimedTitles],
      activeTitleId: s.activeTitleId,
      supplies: Math.round(s.supplies * 10) / 10,
      maxSupplies: s.maxSupplies,
      supplyGatherCooldown: Math.round(s.supplyGatherCooldown * 10) / 10,
      bankSilver: s.bankSilver,
      insuranceUntil: s.insuranceUntil,
      marqueKingdom: s.marqueKingdom
    };
  });
  const wantedBounties = [];
  for (const s of world2.ships.values()) {
    if (!s.alive || !s.wantedBountyId) continue;
    const def = WANTED_BOUNTY_BY_ID[s.wantedBountyId];
    if (!def) continue;
    wantedBounties.push({
      bountyId: def.id,
      shipId: s.id,
      name: def.name,
      title: def.title,
      kingdom: def.kingdom,
      x: Math.round(s.x * 100) / 100,
      z: Math.round(s.z * 100) / 100,
      hp: Math.round(s.hp),
      maxHp: s.maxHp,
      martialPower: def.martialPower,
      rewardSilver: def.rewardSilver,
      rewardNotoriety: def.rewardNotoriety,
      rewardDemonCores: def.rewardDemonCores
    });
  }
  return {
    tick: world2.tick,
    time: Math.round(world2.time * 100) / 100,
    windAngle: Math.round(world2.windAngle * 1e3) / 1e3,
    windSpeed: Math.round(world2.windSpeed * 10) / 10,
    weather: world2.weather,
    timeOfDay: Math.round(world2.timeOfDay * 1e4) / 1e4,
    marketEvent: world2.marketEvent ? {
      ...world2.marketEvent,
      goodIds: [...world2.marketEvent.goodIds]
    } : null,
    seaEncounter: world2.seaEncounter ? { ...world2.seaEncounter } : null,
    onlineCaptains,
    ships,
    projectiles: world2.projectiles.map((p) => ({
      id: p.id,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      z: Math.round(p.z * 10) / 10,
      vx: Math.round(p.vx * 10) / 10,
      vy: Math.round(p.vy * 10) / 10,
      vz: Math.round(p.vz * 10) / 10,
      ammoType: p.ammoType ?? "round",
      ...p.isHighArc ? { isHighArc: true } : {},
      ...p.fromPortId ? { fromPortId: p.fromPortId } : {},
      ...p.targetPortId ? { targetPortId: p.targetPortId } : {},
      ...p.arcProgress !== void 0 ? { arcProgress: Math.round(p.arcProgress * 1e3) / 1e3 } : {}
    })),
    chests: world2.chests.map((c) => ({ ...c })),
    portForts: Array.from(world2.portForts.values()).map((f) => ({
      portId: f.portId,
      fortHp: Math.round(f.fortHp),
      maxFortHp: f.maxFortHp,
      occupiedByShipId: f.occupiedByShipId,
      occupiedByName: f.occupiedByName,
      occupyRemainingSec: Math.round(f.occupyRemainingSec * 10) / 10
    })),
    wantedBounties,
    events
  };
}

// src/server/index.ts
function loadFirebaseConfig() {
  const cfgPath = import_node_path.default.join(process.cwd(), "firebase-applet-config.json");
  const raw = import_node_fs.default.readFileSync(cfgPath, "utf8");
  return JSON.parse(raw);
}
var fbCfg = loadFirebaseConfig();
var adminApp = (0, import_app.getApps)().length > 0 ? (0, import_app.getApps)()[0] : (0, import_app.initializeApp)({ projectId: fbCfg.projectId });
var adminAuth = (0, import_auth.getAuth)(adminApp);
var adminDb = (0, import_firestore.getFirestore)(adminApp, fbCfg.firestoreDatabaseId);
var app = (0, import_express.default)();
app.use(import_express.default.json({ limit: "32kb" }));
var SUBPATH_PREFIXES = ["/games/tidesofthesea", "/games/tides-of-the-free-sea"];
app.use((req, res, next) => {
  const rawPath = req.originalUrl.split("?")[0];
  for (const prefix of SUBPATH_PREFIXES) {
    if (rawPath === prefix) {
      const qs = req.originalUrl.includes("?") ? `?${req.originalUrl.split("?")[1]}` : "";
      res.redirect(301, `${prefix}/${qs}`);
      return;
    }
    if (req.url === prefix || req.url.startsWith(`${prefix}/`) || req.url.startsWith(`${prefix}?`)) {
      req.url = req.url.slice(prefix.length) || "/";
      if (!req.url.startsWith("/")) req.url = `/${req.url}`;
      break;
    }
  }
  next();
});
app.use(import_express.default.static(import_node_path.default.join(process.cwd(), "public")));
var world = createWorld(Math.PI * 0.28);
var socketsByShipId = /* @__PURE__ */ new Map();
var shipIdBySocket = /* @__PURE__ */ new WeakMap();
var nextPlayerNum = 1;
function sanitizeName(raw) {
  const s = typeof raw === "string" ? raw.trim().replace(/[<>]/g, "") : "";
  return (s || `Captain ${nextPlayerNum}`).slice(0, 32);
}
function sanitizeColor(raw) {
  return typeof raw === "string" && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : "#d9483b";
}
function isOfficerId(raw) {
  return typeof raw === "string" && Object.prototype.hasOwnProperty.call(OFFICER_DEFS, raw);
}
function sanitizeRecruitedOfficers(raw) {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isOfficerId)));
}
function sanitizeActiveOfficerId(raw, recruitedOfficers) {
  if (!isOfficerId(raw)) return null;
  return recruitedOfficers.includes(raw) ? raw : null;
}
function isOfficerSlot(raw) {
  return raw === "navigator" || raw === "gunner" || raw === "quartermaster";
}
function sanitizeOfficerDeck(raw, recruitedOfficers, fallbackActive = null) {
  const deck = {
    navigator: null,
    gunner: null,
    quartermaster: null
  };
  const recruitedSet = new Set(recruitedOfficers.filter(isOfficerId));
  const used = /* @__PURE__ */ new Set();
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const src = raw;
    for (const slot of ["navigator", "gunner", "quartermaster"]) {
      const candidate = src[slot];
      if (isOfficerId(candidate) && recruitedSet.has(candidate) && !used.has(candidate)) {
        deck[slot] = candidate;
        used.add(candidate);
      }
    }
  }
  if (!deck.navigator && !deck.gunner && !deck.quartermaster && isOfficerId(fallbackActive) && recruitedSet.has(fallbackActive)) {
    deck.navigator = fallbackActive;
  }
  return deck;
}
function sanitizeOfficerStars(raw, recruitedOfficers) {
  const result = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  const recruitedSet = new Set(recruitedOfficers.filter(isOfficerId));
  for (const [officerId, rawStars] of Object.entries(raw)) {
    if (!recruitedSet.has(officerId)) continue;
    if (typeof rawStars !== "number" && typeof rawStars !== "string") continue;
    const num = Number(rawStars);
    if (!Number.isFinite(num)) continue;
    result[officerId] = clampNumber(Math.floor(num), 1, 3);
  }
  return result;
}
function sanitizeOfficerBonds(raw) {
  const result = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  for (const [officerId, rawBond] of Object.entries(raw)) {
    if (!isOfficerId(officerId)) continue;
    if (typeof rawBond !== "number" && typeof rawBond !== "string") continue;
    if (typeof rawBond === "string" && rawBond.trim() === "") continue;
    const num = Number(rawBond);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.floor(num), 0, 100);
    if (val > 0) {
      result[officerId] = val;
    }
  }
  return result;
}
function isFigureheadId(raw) {
  return typeof raw === "string" && Object.prototype.hasOwnProperty.call(FIGUREHEAD_DEFS, raw);
}
function sanitizeOwnedFigureheads(raw) {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isFigureheadId)));
}
function sanitizeActiveFigureheadId(raw, owned) {
  if (!isFigureheadId(raw)) return null;
  return owned.includes(raw) ? raw : null;
}
function isCabinId(raw) {
  return typeof raw === "string" && Object.prototype.hasOwnProperty.call(CABIN_DEFS, raw);
}
function sanitizeShipCabins(raw, shipClass) {
  if (!Array.isArray(raw)) return [];
  const maxSlots = SHIP_CLASSES[shipClass]?.cabinSlots ?? 0;
  if (maxSlots <= 0) return [];
  return raw.filter(isCabinId).slice(0, maxSlots);
}
function sanitizeCabinOfficers(raw, shipCabins, recruitedOfficers) {
  const recruitedSet = new Set(recruitedOfficers.filter(isOfficerId));
  const used = /* @__PURE__ */ new Set();
  const src = Array.isArray(raw) ? raw : [];
  return shipCabins.map((_, idx) => {
    const candidate = src[idx];
    if (isOfficerId(candidate) && recruitedSet.has(candidate) && !used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
    return null;
  });
}
function isEscortKind(raw) {
  return typeof raw === "string" && Object.prototype.hasOwnProperty.call(ESCORT_DEFS, raw);
}
function sanitizeEscorts(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isEscortKind).slice(0, MAX_ESCORTS);
}
function sanitizePortInvestments(raw) {
  const result = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  for (const [portId, rawLevel] of Object.entries(raw)) {
    if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, portId)) continue;
    if (typeof rawLevel !== "number" && typeof rawLevel !== "string") continue;
    const num = Number(rawLevel);
    if (!Number.isFinite(num)) continue;
    const level = clampNumber(Math.floor(num), 0, 5);
    if (level > 0) {
      result[portId] = level;
    }
  }
  return result;
}
function sanitizePortAffinity(raw) {
  const result = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  for (const [portId, rawVal] of Object.entries(raw)) {
    if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, portId)) continue;
    if (typeof rawVal !== "number" && typeof rawVal !== "string") continue;
    if (typeof rawVal === "string" && rawVal.trim() === "") continue;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.trunc(num), -100, 100);
    if (val !== 0) {
      result[portId] = val;
    }
  }
  return result;
}
function createDefaultKingdomAffinity() {
  const result = {};
  for (const k of Object.keys(KINGDOM_NAMES)) {
    result[k] = 0;
  }
  return result;
}
function sanitizeKingdomAffinity(raw) {
  const result = createDefaultKingdomAffinity();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  const src = raw;
  for (const k of Object.keys(KINGDOM_NAMES)) {
    const rawVal = src[k];
    if (typeof rawVal !== "number" && typeof rawVal !== "string") continue;
    if (typeof rawVal === "string" && rawVal.trim() === "") continue;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.trunc(num), -100, 100);
    result[k] = val === 0 ? 0 : val;
  }
  return result;
}
function createDefaultSectAffinity() {
  const result = {};
  for (const s of Object.keys(SECT_SKILLS)) {
    result[s] = 0;
  }
  return result;
}
function sanitizeSectAffinity(raw) {
  const result = createDefaultSectAffinity();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  const src = raw;
  for (const s of Object.keys(SECT_SKILLS)) {
    const rawVal = src[s];
    if (typeof rawVal !== "number" && typeof rawVal !== "string") continue;
    if (typeof rawVal === "string" && rawVal.trim() === "") continue;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.trunc(num), 0, 100);
    result[s] = val === 0 ? 0 : val;
  }
  return result;
}
function sanitizeCompletedQuests(raw) {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(QUEST_BY_ID, id)
      )
    )
  );
}
function isCaptainTitleId(raw) {
  return typeof raw === "string" && Object.prototype.hasOwnProperty.call(CAPTAIN_TITLE_BY_ID, raw);
}
function sanitizeClaimedTitles(raw) {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isCaptainTitleId)));
}
function sanitizeActiveTitleId(raw, claimed) {
  if (!isCaptainTitleId(raw)) return null;
  return claimed.includes(raw) ? raw : null;
}
function sanitizeSupplies(raw) {
  if (typeof raw !== "number" && typeof raw !== "string") return 110;
  if (typeof raw === "string" && raw.trim() === "") return 110;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 110;
  return clampNumber(num, 0, 500);
}
function sanitizeBankSilver(raw) {
  if (typeof raw !== "number" && typeof raw !== "string") return 0;
  if (typeof raw === "string" && raw.trim() === "") return 0;
  const num = Math.floor(Number(raw));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(1e7, num);
}
function sanitizeInsuranceUntil(raw) {
  if (typeof raw !== "number" && typeof raw !== "string") return 0;
  if (typeof raw === "string" && raw.trim() === "") return 0;
  const num = Math.floor(Number(raw));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}
function sanitizeMarqueKingdom(raw) {
  return raw === "republic" || raw === "shuntian" || raw === "moonrise" || raw === "changfeng" ? raw : null;
}
async function verifyBearerToken(authHeader) {
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}
async function loadOrCreateCaptainDoc(uid, fallbackName, fallbackColor) {
  const ref = adminDb.collection("captains").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    const initial = {
      uid,
      captainName: sanitizeName(fallbackName),
      shipColor: sanitizeColor(fallbackColor),
      treasuryGold: STARTER_TREASURY,
      notoriety: 0,
      shipsSunk: 0,
      hullLevel: 1,
      cannonLevel: 1,
      sailLevel: 1,
      createdAt: import_firestore.FieldValue.serverTimestamp(),
      updatedAt: import_firestore.FieldValue.serverTimestamp()
    };
    await ref.set(initial);
    return {
      uid,
      captainName: initial.captainName,
      shipColor: initial.shipColor,
      treasuryGold: STARTER_TREASURY,
      notoriety: 0,
      shipsSunk: 0,
      hullLevel: 1,
      cannonLevel: 1,
      sailLevel: 1,
      recruitedOfficers: [],
      activeOfficerId: null,
      officerDeck: { navigator: null, gunner: null, quartermaster: null },
      officerStars: {},
      ownedFigureheads: [],
      activeFigureheadId: null,
      shipCabins: [],
      cabinOfficers: [],
      portInvestments: {},
      portAffinity: {},
      kingdomAffinity: createDefaultKingdomAffinity(),
      sectAffinity: createDefaultSectAffinity(),
      claimedTitles: [],
      activeTitleId: null
    };
  }
  const d = snap.data() ?? {};
  const recruitedOfficers = sanitizeRecruitedOfficers(d.recruitedOfficers);
  const activeOfficerId = sanitizeActiveOfficerId(d.activeOfficerId, recruitedOfficers);
  const officerDeck = sanitizeOfficerDeck(d.officerDeck, recruitedOfficers, activeOfficerId);
  const officerStars = sanitizeOfficerStars(d.officerStars, recruitedOfficers);
  const ownedFigureheads = sanitizeOwnedFigureheads(d.ownedFigureheads);
  const activeFigureheadId = sanitizeActiveFigureheadId(d.activeFigureheadId, ownedFigureheads);
  const shipCabins = Array.isArray(d.shipCabins) ? d.shipCabins.filter(isCabinId) : [];
  const cabinOfficers = sanitizeCabinOfficers(d.cabinOfficers, shipCabins, recruitedOfficers);
  const portInvestments = sanitizePortInvestments(d.portInvestments);
  const portAffinity = sanitizePortAffinity(d.portAffinity);
  const kingdomAffinity = sanitizeKingdomAffinity(d.kingdomAffinity);
  const sectAffinity = sanitizeSectAffinity(d.sectAffinity);
  const claimedTitles = sanitizeClaimedTitles(d.claimedTitles);
  const activeTitleId = sanitizeActiveTitleId(d.activeTitleId, claimedTitles);
  return {
    uid,
    captainName: String(d.captainName ?? fallbackName).slice(0, 32),
    shipColor: sanitizeColor(d.shipColor ?? fallbackColor),
    treasuryGold: Math.max(0, Math.floor(Number(d.treasuryGold ?? 0))),
    notoriety: Math.max(0, Math.floor(Number(d.notoriety ?? 0))),
    shipsSunk: Math.max(0, Math.floor(Number(d.shipsSunk ?? 0))),
    hullLevel: clampNumber(Math.floor(Number(d.hullLevel ?? 1)), 1, 5),
    cannonLevel: clampNumber(Math.floor(Number(d.cannonLevel ?? 1)), 1, 5),
    sailLevel: clampNumber(Math.floor(Number(d.sailLevel ?? 1)), 1, 5),
    recruitedOfficers,
    activeOfficerId,
    officerDeck,
    officerStars,
    ownedFigureheads,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    portInvestments,
    portAffinity,
    kingdomAffinity,
    sectAffinity,
    claimedTitles,
    activeTitleId
  };
}
function defaultExtendedSave() {
  return {
    shipClass: "skiff",
    cargoItems: {},
    crew: [],
    recruitedOfficers: [],
    activeOfficerId: null,
    officerDeck: { navigator: null, gunner: null, quartermaster: null },
    officerStars: {},
    officerBonds: {},
    ownedFigureheads: [],
    activeFigureheadId: null,
    shipCabins: [],
    cabinOfficers: [],
    escorts: [],
    kingdomRep: createDefaultKingdomRep(),
    storyProgress: {},
    portInvestments: {},
    portAffinity: {},
    kingdomAffinity: createDefaultKingdomAffinity(),
    sectAffinity: createDefaultSectAffinity(),
    sectSkill: null,
    learnedSkills: [],
    discoveries: [],
    completedQuests: [],
    visitedEvents: [],
    demonCores: 0,
    claimedTitles: [],
    activeTitleId: null,
    supplies: 110,
    bankSilver: 0,
    insuranceUntil: 0,
    marqueKingdom: null
  };
}
async function loadCaptainExtendedSave(uid) {
  const ref = adminDb.collection("captain_saves").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    return defaultExtendedSave();
  }
  const d = snap.data() ?? {};
  const rawClass = d.shipClass;
  const shipClass = typeof rawClass === "string" && Object.prototype.hasOwnProperty.call(SHIP_CLASSES, rawClass) ? rawClass : "skiff";
  const shipCabins = sanitizeShipCabins(d.shipCabins, shipClass);
  const cargoItems = {};
  if (d.cargoItems && typeof d.cargoItems === "object" && !Array.isArray(d.cargoItems)) {
    for (const [k, v] of Object.entries(d.cargoItems)) {
      if (typeof k === "string" && k.length > 0 && k.length <= 64) {
        const qty = Math.floor(Number(v));
        if (Number.isFinite(qty) && qty > 0) {
          cargoItems[k] = qty;
        }
      }
    }
  }
  const crew = Array.isArray(d.crew) ? d.crew.filter(
    (c) => typeof c === "string" && Object.prototype.hasOwnProperty.call(CREW_DEFS, c)
  ).slice(0, SHIP_CLASSES[shipClass].crewCap + getCombinedCabinBonuses(shipCabins).crewCapBonus) : [];
  const recruitedOfficers = sanitizeRecruitedOfficers(d.recruitedOfficers);
  const activeOfficerId = sanitizeActiveOfficerId(d.activeOfficerId, recruitedOfficers);
  const officerDeck = sanitizeOfficerDeck(d.officerDeck, recruitedOfficers, activeOfficerId);
  const officerStars = sanitizeOfficerStars(d.officerStars, recruitedOfficers);
  const officerBonds = sanitizeOfficerBonds(d.officerBonds);
  const cabinOfficers = sanitizeCabinOfficers(d.cabinOfficers, shipCabins, recruitedOfficers);
  const ownedFigureheads = sanitizeOwnedFigureheads(d.ownedFigureheads);
  const activeFigureheadId = sanitizeActiveFigureheadId(d.activeFigureheadId, ownedFigureheads);
  const learnedSkills = Array.isArray(d.learnedSkills) ? Array.from(
    new Set(
      d.learnedSkills.filter(
        (s) => typeof s === "string" && Object.prototype.hasOwnProperty.call(SECT_SKILLS, s)
      )
    )
  ) : [];
  const sectSkill = typeof d.sectSkill === "string" && Object.prototype.hasOwnProperty.call(SECT_SKILLS, d.sectSkill) ? d.sectSkill : null;
  if (sectSkill && !learnedSkills.includes(sectSkill)) {
    learnedSkills.push(sectSkill);
  }
  const discoveries = Array.isArray(d.discoveries) ? Array.from(
    new Set(
      d.discoveries.filter(
        (id) => typeof id === "string" && id.length > 0 && id.length <= 64
      )
    )
  ) : [];
  const completedQuests = sanitizeCompletedQuests(d.completedQuests);
  const visitedEvents = Array.isArray(d.visitedEvents) ? Array.from(
    new Set(
      d.visitedEvents.filter(
        (id) => typeof id === "string" && id.length > 0 && id.length <= 64
      )
    )
  ) : [];
  const escorts = sanitizeEscorts(d.escorts);
  const kingdomRep = createDefaultKingdomRep();
  if (d.kingdomRep && typeof d.kingdomRep === "object" && !Array.isArray(d.kingdomRep)) {
    const rawRep = d.kingdomRep;
    for (const k of Object.keys(kingdomRep)) {
      const val = Math.floor(Number(rawRep[k]));
      if (Number.isFinite(val) && val > 0) {
        kingdomRep[k] = val;
      }
    }
  }
  const storyProgress = {};
  if (d.storyProgress && typeof d.storyProgress === "object" && !Array.isArray(d.storyProgress)) {
    for (const [chainId, rawStage] of Object.entries(d.storyProgress)) {
      const chain = STORY_CHAIN_BY_ID[chainId];
      if (!chain) continue;
      const stage = Math.floor(Number(rawStage));
      if (Number.isFinite(stage) && stage > 0) {
        storyProgress[chainId] = clampNumber(stage, 0, chain.chapters.length);
      }
    }
  }
  const portInvestments = sanitizePortInvestments(d.portInvestments);
  const portAffinity = sanitizePortAffinity(d.portAffinity);
  const kingdomAffinity = sanitizeKingdomAffinity(d.kingdomAffinity);
  const sectAffinity = sanitizeSectAffinity(d.sectAffinity);
  const rawCores = Math.floor(Number(d.demonCores ?? 0));
  const demonCores = Number.isFinite(rawCores) && rawCores > 0 ? rawCores : 0;
  const claimedTitles = sanitizeClaimedTitles(d.claimedTitles);
  const activeTitleId = sanitizeActiveTitleId(d.activeTitleId, claimedTitles);
  const supplies = sanitizeSupplies(d.supplies);
  const bankSilver = sanitizeBankSilver(d.bankSilver);
  const insuranceUntil = sanitizeInsuranceUntil(d.insuranceUntil);
  const marqueKingdom = sanitizeMarqueKingdom(d.marqueKingdom);
  return {
    shipClass,
    cargoItems,
    crew,
    recruitedOfficers,
    activeOfficerId,
    officerDeck,
    officerStars,
    officerBonds,
    ownedFigureheads,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    escorts,
    kingdomRep,
    storyProgress,
    portInvestments,
    portAffinity,
    kingdomAffinity,
    sectAffinity,
    sectSkill,
    learnedSkills,
    discoveries,
    completedQuests,
    visitedEvents,
    demonCores,
    claimedTitles,
    activeTitleId,
    supplies,
    bankSilver,
    insuranceUntil,
    marqueKingdom
  };
}
async function persistCaptainExtendedSave(ship) {
  if (!ship.uid) return;
  try {
    const recruitedOfficers = sanitizeRecruitedOfficers(ship.recruitedOfficers);
    const activeOfficerId = sanitizeActiveOfficerId(ship.activeOfficerId, recruitedOfficers);
    const officerDeck = sanitizeOfficerDeck(ship.officerDeck, recruitedOfficers, activeOfficerId);
    const officerStars = sanitizeOfficerStars(ship.officerStars, recruitedOfficers);
    const officerBonds = sanitizeOfficerBonds(ship.officerBonds);
    const ownedFigureheads = sanitizeOwnedFigureheads(ship.ownedFigureheads);
    const activeFigureheadId = sanitizeActiveFigureheadId(ship.activeFigureheadId, ownedFigureheads);
    const shipCabins = sanitizeShipCabins(ship.shipCabins, ship.shipClass);
    const cabinOfficers = sanitizeCabinOfficers(ship.cabinOfficers, shipCabins, recruitedOfficers);
    const portInvestments = sanitizePortInvestments(ship.portInvestments);
    const portAffinity = sanitizePortAffinity(ship.portAffinity);
    const kingdomAffinity = sanitizeKingdomAffinity(ship.kingdomAffinity);
    const sectAffinity = sanitizeSectAffinity(ship.sectAffinity);
    const completedQuests = sanitizeCompletedQuests(ship.completedQuests);
    const claimedTitles = sanitizeClaimedTitles(ship.claimedTitles);
    const activeTitleId = sanitizeActiveTitleId(ship.activeTitleId, claimedTitles);
    const supplies = sanitizeSupplies(ship.supplies);
    const bankSilver = sanitizeBankSilver(ship.bankSilver);
    const insuranceUntil = sanitizeInsuranceUntil(ship.insuranceUntil);
    const marqueKingdom = sanitizeMarqueKingdom(ship.marqueKingdom);
    const payload = {
      shipClass: ship.shipClass,
      cargoItems: { ...ship.cargoItems },
      crew: [...ship.crew],
      recruitedOfficers,
      activeOfficerId,
      officerDeck,
      officerStars,
      officerBonds,
      ownedFigureheads,
      activeFigureheadId,
      shipCabins,
      cabinOfficers,
      escorts: sanitizeEscorts(ship.escorts),
      kingdomRep: { ...ship.kingdomRep },
      storyProgress: { ...ship.storyProgress },
      portInvestments,
      portAffinity,
      kingdomAffinity,
      sectAffinity,
      sectSkill: ship.sectSkill,
      learnedSkills: [...ship.learnedSkills],
      discoveries: [...ship.discoveries],
      completedQuests,
      visitedEvents: [...ship.visitedEvents],
      demonCores: ship.demonCores,
      claimedTitles,
      activeTitleId,
      supplies,
      bankSilver,
      insuranceUntil,
      marqueKingdom
    };
    await adminDb.collection("captain_saves").doc(ship.uid).set({
      ...payload,
      updatedAt: import_firestore.FieldValue.serverTimestamp()
    });
  } catch (err) {
    console.warn("Could not persist extended captain save:", err.message);
  }
}
function applyExtendedSaveToShip(ship, ext) {
  const cls = Object.prototype.hasOwnProperty.call(SHIP_CLASSES, ext.shipClass) ? ext.shipClass : "skiff";
  const def = SHIP_CLASSES[cls];
  const recruitedOfficers = sanitizeRecruitedOfficers(ext.recruitedOfficers);
  const activeOfficerId = sanitizeActiveOfficerId(ext.activeOfficerId, recruitedOfficers);
  const officerDeck = sanitizeOfficerDeck(ext.officerDeck, recruitedOfficers, activeOfficerId);
  const officerStars = sanitizeOfficerStars(ext.officerStars, recruitedOfficers);
  const officerBonds = sanitizeOfficerBonds(ext.officerBonds);
  const ownedFigureheads = sanitizeOwnedFigureheads(ext.ownedFigureheads);
  const activeFigureheadId = sanitizeActiveFigureheadId(ext.activeFigureheadId, ownedFigureheads);
  const shipCabins = sanitizeShipCabins(ext.shipCabins, cls);
  const cabinOfficers = sanitizeCabinOfficers(ext.cabinOfficers, shipCabins, recruitedOfficers);
  const escorts = sanitizeEscorts(ext.escorts);
  const kingdomRep = createDefaultKingdomRep();
  if (ext.kingdomRep) {
    for (const k of Object.keys(kingdomRep)) {
      const val = ext.kingdomRep[k];
      if (typeof val === "number" && Number.isFinite(val) && val > 0) {
        kingdomRep[k] = Math.floor(val);
      }
    }
  }
  const storyProgress = {};
  if (ext.storyProgress && typeof ext.storyProgress === "object") {
    for (const [chainId, rawStage] of Object.entries(ext.storyProgress)) {
      const chain = STORY_CHAIN_BY_ID[chainId];
      if (!chain) continue;
      const stage = Math.floor(Number(rawStage));
      if (Number.isFinite(stage) && stage > 0) {
        storyProgress[chainId] = clampNumber(stage, 0, chain.chapters.length);
      }
    }
  }
  const portInvestments = sanitizePortInvestments(ext.portInvestments);
  const portAffinity = sanitizePortAffinity(ext.portAffinity);
  const kingdomAffinity = sanitizeKingdomAffinity(ext.kingdomAffinity);
  const sectAffinity = sanitizeSectAffinity(ext.sectAffinity);
  const claimedTitles = sanitizeClaimedTitles(ext.claimedTitles);
  const activeTitleId = sanitizeActiveTitleId(ext.activeTitleId, claimedTitles);
  ship.shipClass = cls;
  ship.escorts = escorts;
  ship.escortCooldowns = escorts.map(() => 0);
  ship.kingdomRep = kingdomRep;
  ship.storyProgress = storyProgress;
  ship.portInvestments = portInvestments;
  ship.portAffinity = portAffinity;
  ship.kingdomAffinity = kingdomAffinity;
  ship.sectAffinity = sectAffinity;
  ship.recruitedOfficers = recruitedOfficers;
  ship.officerDeck = officerDeck;
  ship.activeOfficerId = officerDeck.navigator ?? officerDeck.gunner ?? officerDeck.quartermaster ?? null;
  ship.officerStars = officerStars;
  ship.officerBonds = officerBonds;
  ship.ownedFigureheads = ownedFigureheads;
  ship.activeFigureheadId = activeFigureheadId;
  ship.shipCabins = shipCabins;
  ship.cabinOfficers = cabinOfficers;
  ship.cargoCap = getShipCargoCapacity(ship);
  ship.crewCap = getShipCrewCap(ship);
  ship.cargoItems = { ...ext.cargoItems };
  ship.crew = [...ext.crew].slice(0, ship.crewCap);
  ship.sectSkill = ext.sectSkill;
  ship.learnedSkills = [...ext.learnedSkills];
  ship.discoveries = [...ext.discoveries];
  ship.completedQuests = sanitizeCompletedQuests(ext.completedQuests);
  ship.visitedEvents = [...ext.visitedEvents];
  ship.demonCores = ext.demonCores;
  ship.claimedTitles = claimedTitles;
  ship.activeTitleId = activeTitleId;
  ship.supplies = sanitizeSupplies(ext.supplies);
  ship.bankSilver = sanitizeBankSilver(ext.bankSilver);
  ship.insuranceUntil = sanitizeInsuranceUntil(ext.insuranceUntil);
  ship.marqueKingdom = sanitizeMarqueKingdom(ext.marqueKingdom);
  ship.maxHp = maxHpForShip(
    cls,
    ship.hullUpgrade,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    officerStars,
    escorts
  );
  ship.hp = Math.min(ship.maxHp, ship.hp || ship.maxHp);
}
async function persistCaptainProgress(ship) {
  if (!ship.uid) return;
  try {
    await Promise.all([
      adminDb.collection("captains").doc(ship.uid).set(
        {
          uid: ship.uid,
          captainName: ship.name,
          shipColor: ship.color,
          treasuryGold: ship.treasuryGold,
          notoriety: ship.notoriety,
          shipsSunk: ship.shipsSunk,
          hullLevel: ship.hullUpgrade,
          cannonLevel: ship.cannonUpgrade,
          sailLevel: ship.sailUpgrade,
          updatedAt: import_firestore.FieldValue.serverTimestamp()
        },
        { merge: true }
      ),
      persistCaptainExtendedSave(ship)
    ]);
  } catch (err) {
    console.warn("Could not persist captain progress:", err.message);
  }
}
app.get("/favicon.ico", (_req, res) => {
  res.status(204).end();
});
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    tick: world.tick,
    ships: world.ships.size,
    portsCount: PORTS.length,
    weather: world.weather,
    timeOfDay: Number(world.timeOfDay.toFixed(3)),
    bossAlive: Boolean(world.ships.get("boss-demon-dreadnought")?.alive),
    serpentAlive: Boolean(world.ships.get(SEA_SERPENT_ID)?.alive),
    storyChainsCount: STORY_CHAINS.length,
    marketBoomPort: world.marketEvent?.portId ?? null,
    seaEncounterId: world.seaEncounter?.id ?? null
  });
});
app.post("/api/captain/sync", async (req, res) => {
  const decoded = await verifyBearerToken(req.headers.authorization);
  if (!decoded) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  try {
    const [profile, ext] = await Promise.all([
      loadOrCreateCaptainDoc(
        decoded.uid,
        req.body?.captainName ?? decoded.name ?? "Captain",
        req.body?.shipColor
      ),
      loadCaptainExtendedSave(decoded.uid)
    ]);
    for (const ship of world.ships.values()) {
      if (ship.uid === decoded.uid) {
        ship.name = profile.captainName;
        ship.color = profile.shipColor;
        ship.treasuryGold = Math.max(ship.treasuryGold, profile.treasuryGold);
        ship.notoriety = Math.max(ship.notoriety, profile.notoriety);
        ship.shipsSunk = Math.max(ship.shipsSunk, profile.shipsSunk);
        ship.hullUpgrade = profile.hullLevel;
        ship.cannonUpgrade = profile.cannonLevel;
        ship.sailUpgrade = profile.sailLevel;
        applyExtendedSaveToShip(ship, ext);
      }
    }
    res.json({
      profile: {
        ...profile,
        recruitedOfficers: ext.recruitedOfficers ?? [],
        activeOfficerId: ext.activeOfficerId ?? null,
        officerDeck: ext.officerDeck ?? { navigator: null, gunner: null, quartermaster: null },
        officerStars: ext.officerStars ?? {},
        ownedFigureheads: ext.ownedFigureheads ?? [],
        activeFigureheadId: ext.activeFigureheadId ?? null,
        shipCabins: ext.shipCabins ?? [],
        cabinOfficers: ext.cabinOfficers ?? [],
        portInvestments: ext.portInvestments ?? {},
        portAffinity: ext.portAffinity ?? {},
        kingdomAffinity: ext.kingdomAffinity ?? createDefaultKingdomAffinity(),
        sectAffinity: ext.sectAffinity ?? createDefaultSectAffinity(),
        claimedTitles: ext.claimedTitles ?? [],
        activeTitleId: ext.activeTitleId ?? null,
        marqueKingdom: ext.marqueKingdom ?? null
      },
      extended: ext
    });
  } catch (err) {
    console.error("Error syncing captain:", err);
    res.status(500).json({ error: "Failed to sync captain profile." });
  }
});
app.post("/api/captain/upgrade", async (req, res) => {
  const decoded = await verifyBearerToken(req.headers.authorization);
  if (!decoded) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const kind = req.body?.kind;
  if (kind !== "hull" && kind !== "cannon" && kind !== "sail") {
    res.status(400).json({ error: "Invalid upgrade type." });
    return;
  }
  try {
    const ref = adminDb.collection("captains").doc(decoded.uid);
    const liveShip = Array.from(world.ships.values()).find((s) => s.uid === decoded.uid) ?? null;
    if (liveShip) {
      const result2 = applyUpgrade(liveShip, kind);
      if (!result2.ok) {
        res.status(400).json({ error: result2.error });
        return;
      }
      await persistCaptainProgress(liveShip);
      res.json({
        ok: true,
        kind,
        level: result2.level,
        cost: result2.cost,
        treasuryGold: liveShip.treasuryGold,
        hullLevel: liveShip.hullUpgrade,
        cannonLevel: liveShip.cannonUpgrade,
        sailLevel: liveShip.sailUpgrade
      });
      return;
    }
    const profile = await loadOrCreateCaptainDoc(decoded.uid, decoded.name ?? "Captain", "#d9483b");
    const tempShip = createShip({
      id: "temp",
      uid: decoded.uid,
      name: profile.captainName,
      color: profile.shipColor,
      treasuryGold: profile.treasuryGold,
      notoriety: profile.notoriety,
      shipsSunk: profile.shipsSunk,
      hullUpgrade: profile.hullLevel,
      cannonUpgrade: profile.cannonLevel,
      sailUpgrade: profile.sailLevel
    });
    const result = applyUpgrade(tempShip, kind);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    await ref.set(
      {
        treasuryGold: tempShip.treasuryGold,
        hullLevel: tempShip.hullUpgrade,
        cannonLevel: tempShip.cannonUpgrade,
        sailLevel: tempShip.sailUpgrade,
        updatedAt: import_firestore.FieldValue.serverTimestamp()
      },
      { merge: true }
    );
    res.json({
      ok: true,
      kind,
      level: result.level,
      cost: result.cost,
      treasuryGold: tempShip.treasuryGold,
      hullLevel: tempShip.hullUpgrade,
      cannonLevel: tempShip.cannonUpgrade,
      sailLevel: tempShip.sailUpgrade
    });
  } catch (err) {
    console.error("Upgrade error:", err);
    res.status(500).json({ error: "Upgrade failed." });
  }
});
var server = import_node_http.default.createServer(app);
var wss = new import_ws.WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  if (pathname === "/ws" || pathname.endsWith("/ws")) {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  } else {
    socket.destroy();
  }
});
function sendJson(ws, payload) {
  if (ws.readyState === import_ws.WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}
wss.on("connection", (ws) => {
  ws.on("message", async (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    const type = msg.type;
    if (type === "join") {
      const joinOfficers = sanitizeRecruitedOfficers(msg.recruitedOfficers);
      const joinActiveOfficer = sanitizeActiveOfficerId(msg.activeOfficerId, joinOfficers);
      const joinOfficerDeck = sanitizeOfficerDeck(
        msg.officerDeck,
        joinOfficers,
        joinActiveOfficer
      );
      const joinOfficerStars = sanitizeOfficerStars(msg.officerStars, joinOfficers);
      const joinOfficerBonds = sanitizeOfficerBonds(msg.officerBonds);
      const joinFigureheads = sanitizeOwnedFigureheads(msg.ownedFigureheads);
      const joinActiveFigurehead = sanitizeActiveFigureheadId(
        msg.activeFigureheadId,
        joinFigureheads
      );
      const joinShipClass = typeof msg.shipClass === "string" && Object.prototype.hasOwnProperty.call(SHIP_CLASSES, msg.shipClass) ? msg.shipClass : "skiff";
      const joinCabins = sanitizeShipCabins(msg.shipCabins, joinShipClass);
      const joinCabinOfficers = sanitizeCabinOfficers(
        msg.cabinOfficers,
        joinCabins,
        joinOfficers
      );
      const joinPortInvestments = sanitizePortInvestments(msg.portInvestments);
      const joinPortAffinity = sanitizePortAffinity(msg.portAffinity);
      const joinKingdomAffinity = sanitizeKingdomAffinity(msg.kingdomAffinity);
      const joinSectAffinity = sanitizeSectAffinity(msg.sectAffinity);
      const joinCompletedQuests = sanitizeCompletedQuests(msg.completedQuests);
      const joinClaimedTitles = sanitizeClaimedTitles(msg.claimedTitles);
      const joinActiveTitleId = sanitizeActiveTitleId(msg.activeTitleId, joinClaimedTitles);
      const joinSupplies = sanitizeSupplies(msg.supplies);
      const joinBankSilver = sanitizeBankSilver(msg.bankSilver);
      const joinInsuranceUntil = sanitizeInsuranceUntil(msg.insuranceUntil);
      const joinMarqueKingdom = sanitizeMarqueKingdom(msg.marqueKingdom);
      const existingId = shipIdBySocket.get(ws);
      if (existingId && world.ships.has(existingId)) {
        const ship3 = world.ships.get(existingId);
        ship3.name = sanitizeName(msg.name);
        ship3.color = sanitizeColor(msg.color);
        if (typeof msg.idToken === "string" && msg.idToken.length > 10) {
          const decoded = await verifyBearerToken(`Bearer ${msg.idToken}`);
          if (decoded) {
            try {
              const [p, ext2] = await Promise.all([
                loadOrCreateCaptainDoc(decoded.uid, ship3.name, ship3.color),
                loadCaptainExtendedSave(decoded.uid)
              ]);
              ship3.uid = decoded.uid;
              ship3.name = p.captainName;
              ship3.color = p.shipColor;
              ship3.treasuryGold = Math.max(ship3.treasuryGold, p.treasuryGold);
              ship3.notoriety = Math.max(ship3.notoriety, p.notoriety);
              ship3.shipsSunk = Math.max(ship3.shipsSunk, p.shipsSunk);
              ship3.hullUpgrade = p.hullLevel;
              ship3.cannonUpgrade = p.cannonLevel;
              ship3.sailUpgrade = p.sailLevel;
              applyExtendedSaveToShip(ship3, ext2);
              ship3.maxHp = maxHpForShip(
                ship3.shipClass,
                p.hullLevel,
                ship3.activeFigureheadId,
                ship3.shipCabins,
                ship3.cabinOfficers,
                ship3.officerStars,
                ship3.escorts
              );
              ship3.hp = ship3.maxHp;
            } catch (err) {
              console.warn("Join auth hydrate warning:", err.message);
            }
          }
        } else if (!ship3.uid && (msg.recruitedOfficers !== void 0 || msg.activeOfficerId !== void 0 || msg.officerDeck !== void 0 || msg.officerStars !== void 0 || msg.officerBonds !== void 0 || msg.ownedFigureheads !== void 0 || msg.activeFigureheadId !== void 0 || msg.shipCabins !== void 0 || msg.cabinOfficers !== void 0 || msg.portInvestments !== void 0 || msg.portAffinity !== void 0 || msg.kingdomAffinity !== void 0 || msg.sectAffinity !== void 0 || msg.completedQuests !== void 0 || msg.claimedTitles !== void 0 || msg.activeTitleId !== void 0 || msg.supplies !== void 0 || msg.bankSilver !== void 0 || msg.insuranceUntil !== void 0 || msg.marqueKingdom !== void 0)) {
          if (msg.recruitedOfficers !== void 0 || msg.activeOfficerId !== void 0 || msg.officerDeck !== void 0 || msg.officerStars !== void 0) {
            const mergedOfficers = sanitizeRecruitedOfficers([
              ...ship3.recruitedOfficers,
              ...joinOfficers
            ]);
            ship3.recruitedOfficers = mergedOfficers;
            if (msg.activeOfficerId !== void 0) {
              ship3.activeOfficerId = sanitizeActiveOfficerId(
                msg.activeOfficerId,
                mergedOfficers
              );
            }
            if (msg.officerDeck !== void 0 || msg.activeOfficerId !== void 0) {
              ship3.officerDeck = sanitizeOfficerDeck(
                msg.officerDeck !== void 0 ? msg.officerDeck : ship3.officerDeck,
                mergedOfficers,
                ship3.activeOfficerId
              );
              ship3.activeOfficerId = ship3.officerDeck.navigator ?? ship3.officerDeck.gunner ?? ship3.officerDeck.quartermaster ?? null;
            }
            const mergedStars = sanitizeOfficerStars(ship3.officerStars, mergedOfficers);
            if (msg.officerStars !== void 0) {
              for (const [officerId, stars] of Object.entries(
                sanitizeOfficerStars(msg.officerStars, mergedOfficers)
              )) {
                mergedStars[officerId] = Math.max(mergedStars[officerId] ?? 1, stars);
              }
            }
            ship3.officerStars = mergedStars;
            ship3.cargoCap = getShipCargoCapacity(ship3);
          }
          if (msg.officerBonds !== void 0) {
            const mergedBonds = sanitizeOfficerBonds(ship3.officerBonds);
            for (const [officerId, bond] of Object.entries(joinOfficerBonds)) {
              mergedBonds[officerId] = Math.max(mergedBonds[officerId] ?? 0, bond);
            }
            ship3.officerBonds = mergedBonds;
          }
          if (msg.ownedFigureheads !== void 0 || msg.activeFigureheadId !== void 0) {
            const mergedFigureheads = sanitizeOwnedFigureheads([
              ...ship3.ownedFigureheads,
              ...joinFigureheads
            ]);
            ship3.ownedFigureheads = mergedFigureheads;
            if (msg.activeFigureheadId !== void 0) {
              ship3.activeFigureheadId = sanitizeActiveFigureheadId(
                msg.activeFigureheadId,
                mergedFigureheads
              );
              ship3.maxHp = maxHpForShip(
                ship3.shipClass,
                ship3.hullUpgrade,
                ship3.activeFigureheadId,
                ship3.shipCabins,
                ship3.cabinOfficers,
                ship3.officerStars,
                ship3.escorts
              );
              ship3.hp = Math.min(ship3.maxHp, ship3.hp);
            }
          }
          if (msg.shipCabins !== void 0) {
            ship3.shipCabins = sanitizeShipCabins(msg.shipCabins, ship3.shipClass);
          }
          if (msg.cabinOfficers !== void 0 || msg.shipCabins !== void 0 || msg.recruitedOfficers !== void 0) {
            ship3.cabinOfficers = sanitizeCabinOfficers(
              msg.cabinOfficers !== void 0 ? msg.cabinOfficers : ship3.cabinOfficers,
              ship3.shipCabins,
              ship3.recruitedOfficers
            );
            ship3.cargoCap = getShipCargoCapacity(ship3);
            ship3.crewCap = getShipCrewCap(ship3);
            ship3.crew = ship3.crew.slice(0, ship3.crewCap);
            ship3.maxHp = maxHpForShip(
              ship3.shipClass,
              ship3.hullUpgrade,
              ship3.activeFigureheadId,
              ship3.shipCabins,
              ship3.cabinOfficers,
              ship3.officerStars,
              ship3.escorts
            );
            ship3.hp = Math.min(ship3.maxHp, ship3.hp);
          }
          if (msg.portInvestments !== void 0) {
            const mergedInvestments = sanitizePortInvestments(ship3.portInvestments);
            for (const [portId, level] of Object.entries(joinPortInvestments)) {
              mergedInvestments[portId] = Math.max(mergedInvestments[portId] ?? 0, level);
            }
            ship3.portInvestments = mergedInvestments;
          }
          if (msg.portAffinity !== void 0) {
            const mergedPortAffinity = sanitizePortAffinity(ship3.portAffinity);
            for (const [portId, val] of Object.entries(joinPortAffinity)) {
              if (mergedPortAffinity[portId] === void 0) {
                mergedPortAffinity[portId] = val;
              }
            }
            ship3.portAffinity = mergedPortAffinity;
          }
          if (msg.kingdomAffinity !== void 0) {
            const mergedKingdomAffinity = sanitizeKingdomAffinity(ship3.kingdomAffinity);
            for (const k of Object.keys(KINGDOM_NAMES)) {
              if (mergedKingdomAffinity[k] === 0 && joinKingdomAffinity[k] !== 0) {
                mergedKingdomAffinity[k] = joinKingdomAffinity[k];
              }
            }
            ship3.kingdomAffinity = mergedKingdomAffinity;
          }
          if (msg.sectAffinity !== void 0) {
            const mergedSectAffinity = sanitizeSectAffinity(ship3.sectAffinity);
            for (const s of Object.keys(SECT_SKILLS)) {
              mergedSectAffinity[s] = Math.max(mergedSectAffinity[s], joinSectAffinity[s]);
            }
            ship3.sectAffinity = mergedSectAffinity;
          }
          if (msg.completedQuests !== void 0) {
            ship3.completedQuests = sanitizeCompletedQuests([
              ...ship3.completedQuests,
              ...joinCompletedQuests
            ]);
          }
          if (msg.claimedTitles !== void 0 || msg.activeTitleId !== void 0) {
            const mergedTitles = sanitizeClaimedTitles([
              ...ship3.claimedTitles,
              ...joinClaimedTitles
            ]);
            ship3.claimedTitles = mergedTitles;
            ship3.activeTitleId = sanitizeActiveTitleId(
              msg.activeTitleId !== void 0 ? msg.activeTitleId : ship3.activeTitleId,
              mergedTitles
            );
          }
          if (msg.supplies !== void 0) {
            ship3.supplies = joinSupplies;
          }
          if (msg.bankSilver !== void 0) {
            ship3.bankSilver = Math.max(ship3.bankSilver, joinBankSilver);
          }
          if (msg.insuranceUntil !== void 0) {
            ship3.insuranceUntil = Math.max(ship3.insuranceUntil, joinInsuranceUntil);
          }
          if (msg.marqueKingdom !== void 0) {
            ship3.marqueKingdom = joinMarqueKingdom;
          }
        }
        sendJson(ws, { type: "welcome", playerId: existingId });
        return;
      }
      const id = `p-${nextPlayerNum++}-${Math.random().toString(36).slice(2, 6)}`;
      let name = sanitizeName(msg.name);
      let color = sanitizeColor(msg.color);
      let uid = null;
      let stats = {
        treasuryGold: STARTER_TREASURY,
        notoriety: 0,
        shipsSunk: 0,
        hull: 1,
        cannon: 1,
        sail: 1
      };
      let ext = null;
      if (typeof msg.idToken === "string" && msg.idToken.length > 10) {
        const decoded = await verifyBearerToken(`Bearer ${msg.idToken}`);
        if (decoded) {
          try {
            const [p, loadedExt] = await Promise.all([
              loadOrCreateCaptainDoc(decoded.uid, name, color),
              loadCaptainExtendedSave(decoded.uid)
            ]);
            uid = decoded.uid;
            name = p.captainName;
            color = p.shipColor;
            stats = {
              treasuryGold: p.treasuryGold,
              notoriety: p.notoriety,
              shipsSunk: p.shipsSunk,
              hull: p.hullLevel,
              cannon: p.cannonLevel,
              sail: p.sailLevel
            };
            ext = loadedExt;
          } catch (err) {
            console.warn("Auth hydrate skipped:", err.message);
          }
        }
      }
      const ship2 = createShip({
        id,
        uid,
        name,
        color,
        kind: "player",
        treasuryGold: stats.treasuryGold,
        notoriety: stats.notoriety,
        shipsSunk: stats.shipsSunk,
        hullUpgrade: stats.hull,
        cannonUpgrade: stats.cannon,
        sailUpgrade: stats.sail,
        recruitedOfficers: joinOfficers,
        activeOfficerId: joinActiveOfficer,
        officerDeck: joinOfficerDeck,
        officerStars: joinOfficerStars,
        officerBonds: joinOfficerBonds,
        ownedFigureheads: joinFigureheads,
        activeFigureheadId: joinActiveFigurehead,
        shipCabins: joinCabins,
        cabinOfficers: joinCabinOfficers,
        portInvestments: joinPortInvestments,
        portAffinity: joinPortAffinity,
        kingdomAffinity: joinKingdomAffinity,
        sectAffinity: joinSectAffinity,
        completedQuests: joinCompletedQuests,
        claimedTitles: joinClaimedTitles,
        activeTitleId: joinActiveTitleId,
        supplies: joinSupplies,
        bankSilver: joinBankSilver,
        insuranceUntil: joinInsuranceUntil,
        marqueKingdom: joinMarqueKingdom
      });
      if (ext) {
        applyExtendedSaveToShip(ship2, ext);
        ship2.hp = ship2.maxHp;
      }
      world.ships.set(id, ship2);
      socketsByShipId.set(id, ws);
      shipIdBySocket.set(ws, id);
      sendJson(ws, { type: "welcome", playerId: id });
      world.pendingEvents.push({
        type: "callout",
        x: ship2.x,
        y: 0,
        z: ship2.z,
        shipId: id,
        text: `${ship2.name} \u63DA\u5E06\u99DB\u5165\u842C\u6D0B\uFF01`,
        textI18n: {
          "zh-TW": `${ship2.name} \u63DA\u5E06\u99DB\u5165\u842C\u6D0B\uFF01`,
          "zh-CN": `${ship2.name} \u626C\u5E06\u9A76\u5165\u4E07\u6D0B\uFF01`,
          en: `${ship2.name} entered the Myriad Sea!`
        }
      });
      return;
    }
    const shipId = shipIdBySocket.get(ws);
    if (!shipId) return;
    const ship = world.ships.get(shipId);
    if (!ship) return;
    if (type === "input") {
      applyShipInputMessage(ship, msg);
    } else if (type === "update_look") {
      ship.name = sanitizeName(msg.name);
      ship.color = sanitizeColor(msg.color);
    } else if (type === "upgrade_guest") {
      const kind = msg.kind;
      if (kind === "hull" || kind === "cannon" || kind === "sail") {
        const result = applyUpgrade(ship, kind);
        if (result.ok && ship.uid) {
          void persistCaptainProgress(ship);
        }
        sendJson(ws, { type: "upgrade_result", kind, ...result });
      }
    } else if (type === "port_action") {
      const sanitized = sanitizePortActionPayload(ship, msg.payload);
      if (!sanitized.ok) {
        sendJson(ws, {
          type: "port_action_result",
          ...sanitized.action ? { action: sanitized.action } : {},
          ok: false,
          error: sanitized.error
        });
        return;
      }
      const payload = sanitized.payload;
      const result = applyPortAction(world, ship, payload);
      if (result.event) {
        world.pendingEvents.push(result.event);
      }
      if (result.ok && ship.uid) {
        void persistCaptainProgress(ship);
      }
      sendJson(ws, { type: "port_action_result", action: payload.action, ...result });
    } else if (type === "gather_supplies") {
      const result = triggerGatherSupplies(world, shipId, Date.now());
      if (result.ok && ship.uid) {
        void persistCaptainProgress(ship);
      }
      sendJson(ws, { type: "gather_supplies_result", ...result });
    }
  });
  ws.on("close", () => {
    const id = shipIdBySocket.get(ws);
    if (id) {
      const s = world.ships.get(id);
      if (s && s.uid) void persistCaptainProgress(s);
      world.ships.delete(id);
      socketsByShipId.delete(id);
    }
  });
});
var eventSeq = 0;
var recentEvents = [];
var httpLastSeen = /* @__PURE__ */ new Map();
function recordEvents(events) {
  for (const ev of events) {
    eventSeq += 1;
    recentEvents.push({ seq: eventSeq, event: ev });
  }
  if (recentEvents.length > 160) {
    recentEvents.splice(0, recentEvents.length - 160);
  }
}
async function createOrRefreshPlayer(opts) {
  const joinOfficers = sanitizeRecruitedOfficers(opts.recruitedOfficers);
  const joinActiveOfficer = sanitizeActiveOfficerId(opts.activeOfficerId, joinOfficers);
  const joinOfficerDeck = sanitizeOfficerDeck(
    opts.officerDeck,
    joinOfficers,
    joinActiveOfficer
  );
  const joinOfficerStars = sanitizeOfficerStars(opts.officerStars, joinOfficers);
  const joinOfficerBonds = sanitizeOfficerBonds(opts.officerBonds);
  const joinFigureheads = sanitizeOwnedFigureheads(opts.ownedFigureheads);
  const joinActiveFigurehead = sanitizeActiveFigureheadId(
    opts.activeFigureheadId,
    joinFigureheads
  );
  const joinShipClass = typeof opts.shipClass === "string" && Object.prototype.hasOwnProperty.call(SHIP_CLASSES, opts.shipClass) ? opts.shipClass : "skiff";
  const joinCabins = sanitizeShipCabins(opts.shipCabins, joinShipClass);
  const joinCabinOfficers = sanitizeCabinOfficers(
    opts.cabinOfficers,
    joinCabins,
    joinOfficers
  );
  const joinPortInvestments = sanitizePortInvestments(opts.portInvestments);
  const joinPortAffinity = sanitizePortAffinity(opts.portAffinity);
  const joinKingdomAffinity = sanitizeKingdomAffinity(opts.kingdomAffinity);
  const joinSectAffinity = sanitizeSectAffinity(opts.sectAffinity);
  const joinCompletedQuests = sanitizeCompletedQuests(opts.completedQuests);
  const joinClaimedTitles = sanitizeClaimedTitles(opts.claimedTitles);
  const joinActiveTitleId = sanitizeActiveTitleId(opts.activeTitleId, joinClaimedTitles);
  const joinSupplies = sanitizeSupplies(opts.supplies);
  const joinBankSilver = sanitizeBankSilver(opts.bankSilver);
  const joinInsuranceUntil = sanitizeInsuranceUntil(opts.insuranceUntil);
  const joinMarqueKingdom = sanitizeMarqueKingdom(opts.marqueKingdom);
  if (opts.existingId && world.ships.has(opts.existingId)) {
    const ship2 = world.ships.get(opts.existingId);
    ship2.name = sanitizeName(opts.name);
    ship2.color = sanitizeColor(opts.color);
    if (typeof opts.idToken === "string" && opts.idToken.length > 10) {
      const decoded = await verifyBearerToken(`Bearer ${opts.idToken}`);
      if (decoded) {
        try {
          const [p, ext2] = await Promise.all([
            loadOrCreateCaptainDoc(decoded.uid, ship2.name, ship2.color),
            loadCaptainExtendedSave(decoded.uid)
          ]);
          ship2.uid = decoded.uid;
          ship2.name = p.captainName;
          ship2.color = p.shipColor;
          ship2.treasuryGold = Math.max(ship2.treasuryGold, p.treasuryGold);
          ship2.notoriety = Math.max(ship2.notoriety, p.notoriety);
          ship2.shipsSunk = Math.max(ship2.shipsSunk, p.shipsSunk);
          ship2.hullUpgrade = p.hullLevel;
          ship2.cannonUpgrade = p.cannonLevel;
          ship2.sailUpgrade = p.sailLevel;
          applyExtendedSaveToShip(ship2, ext2);
          ship2.maxHp = maxHpForShip(
            ship2.shipClass,
            p.hullLevel,
            ship2.activeFigureheadId,
            ship2.shipCabins,
            ship2.cabinOfficers,
            ship2.officerStars,
            ship2.escorts
          );
          ship2.hp = ship2.maxHp;
        } catch (err) {
          console.warn("Auth hydrate warning:", err.message);
        }
      }
    } else if (!ship2.uid && (opts.recruitedOfficers !== void 0 || opts.activeOfficerId !== void 0 || opts.officerDeck !== void 0 || opts.officerStars !== void 0 || opts.officerBonds !== void 0 || opts.ownedFigureheads !== void 0 || opts.activeFigureheadId !== void 0 || opts.shipCabins !== void 0 || opts.cabinOfficers !== void 0 || opts.portInvestments !== void 0 || opts.portAffinity !== void 0 || opts.kingdomAffinity !== void 0 || opts.sectAffinity !== void 0 || opts.completedQuests !== void 0 || opts.claimedTitles !== void 0 || opts.activeTitleId !== void 0 || opts.supplies !== void 0 || opts.bankSilver !== void 0 || opts.insuranceUntil !== void 0 || opts.marqueKingdom !== void 0)) {
      if (opts.recruitedOfficers !== void 0 || opts.activeOfficerId !== void 0 || opts.officerDeck !== void 0 || opts.officerStars !== void 0) {
        const mergedOfficers = sanitizeRecruitedOfficers([
          ...ship2.recruitedOfficers,
          ...joinOfficers
        ]);
        ship2.recruitedOfficers = mergedOfficers;
        if (opts.activeOfficerId !== void 0) {
          ship2.activeOfficerId = sanitizeActiveOfficerId(
            opts.activeOfficerId,
            mergedOfficers
          );
        }
        if (opts.officerDeck !== void 0 || opts.activeOfficerId !== void 0) {
          ship2.officerDeck = sanitizeOfficerDeck(
            opts.officerDeck !== void 0 ? opts.officerDeck : ship2.officerDeck,
            mergedOfficers,
            ship2.activeOfficerId
          );
          ship2.activeOfficerId = ship2.officerDeck.navigator ?? ship2.officerDeck.gunner ?? ship2.officerDeck.quartermaster ?? null;
        }
        const mergedStars = sanitizeOfficerStars(ship2.officerStars, mergedOfficers);
        if (opts.officerStars !== void 0) {
          for (const [officerId, stars] of Object.entries(
            sanitizeOfficerStars(opts.officerStars, mergedOfficers)
          )) {
            mergedStars[officerId] = Math.max(mergedStars[officerId] ?? 1, stars);
          }
        }
        ship2.officerStars = mergedStars;
        ship2.cargoCap = getShipCargoCapacity(ship2);
      }
      if (opts.officerBonds !== void 0) {
        const mergedBonds = sanitizeOfficerBonds(ship2.officerBonds);
        for (const [officerId, bond] of Object.entries(joinOfficerBonds)) {
          mergedBonds[officerId] = Math.max(mergedBonds[officerId] ?? 0, bond);
        }
        ship2.officerBonds = mergedBonds;
      }
      if (opts.ownedFigureheads !== void 0 || opts.activeFigureheadId !== void 0) {
        const mergedFigureheads = sanitizeOwnedFigureheads([
          ...ship2.ownedFigureheads,
          ...joinFigureheads
        ]);
        ship2.ownedFigureheads = mergedFigureheads;
        if (opts.activeFigureheadId !== void 0) {
          ship2.activeFigureheadId = sanitizeActiveFigureheadId(
            opts.activeFigureheadId,
            mergedFigureheads
          );
          ship2.maxHp = maxHpForShip(
            ship2.shipClass,
            ship2.hullUpgrade,
            ship2.activeFigureheadId,
            ship2.shipCabins,
            ship2.cabinOfficers,
            ship2.officerStars,
            ship2.escorts
          );
          ship2.hp = Math.min(ship2.maxHp, ship2.hp);
        }
      }
      if (opts.shipCabins !== void 0) {
        ship2.shipCabins = sanitizeShipCabins(opts.shipCabins, ship2.shipClass);
      }
      if (opts.cabinOfficers !== void 0 || opts.shipCabins !== void 0 || opts.recruitedOfficers !== void 0) {
        ship2.cabinOfficers = sanitizeCabinOfficers(
          opts.cabinOfficers !== void 0 ? opts.cabinOfficers : ship2.cabinOfficers,
          ship2.shipCabins,
          ship2.recruitedOfficers
        );
        ship2.cargoCap = getShipCargoCapacity(ship2);
        ship2.crewCap = getShipCrewCap(ship2);
        ship2.crew = ship2.crew.slice(0, ship2.crewCap);
        ship2.maxHp = maxHpForShip(
          ship2.shipClass,
          ship2.hullUpgrade,
          ship2.activeFigureheadId,
          ship2.shipCabins,
          ship2.cabinOfficers,
          ship2.officerStars,
          ship2.escorts
        );
        ship2.hp = Math.min(ship2.maxHp, ship2.hp);
      }
      if (opts.portInvestments !== void 0) {
        const mergedInvestments = sanitizePortInvestments(ship2.portInvestments);
        for (const [portId, level] of Object.entries(joinPortInvestments)) {
          mergedInvestments[portId] = Math.max(mergedInvestments[portId] ?? 0, level);
        }
        ship2.portInvestments = mergedInvestments;
      }
      if (opts.portAffinity !== void 0) {
        const mergedPortAffinity = sanitizePortAffinity(ship2.portAffinity);
        for (const [portId, val] of Object.entries(joinPortAffinity)) {
          if (mergedPortAffinity[portId] === void 0) {
            mergedPortAffinity[portId] = val;
          }
        }
        ship2.portAffinity = mergedPortAffinity;
      }
      if (opts.kingdomAffinity !== void 0) {
        const mergedKingdomAffinity = sanitizeKingdomAffinity(ship2.kingdomAffinity);
        for (const k of Object.keys(KINGDOM_NAMES)) {
          if (mergedKingdomAffinity[k] === 0 && joinKingdomAffinity[k] !== 0) {
            mergedKingdomAffinity[k] = joinKingdomAffinity[k];
          }
        }
        ship2.kingdomAffinity = mergedKingdomAffinity;
      }
      if (opts.sectAffinity !== void 0) {
        const mergedSectAffinity = sanitizeSectAffinity(ship2.sectAffinity);
        for (const s of Object.keys(SECT_SKILLS)) {
          mergedSectAffinity[s] = Math.max(mergedSectAffinity[s], joinSectAffinity[s]);
        }
        ship2.sectAffinity = mergedSectAffinity;
      }
      if (opts.completedQuests !== void 0) {
        ship2.completedQuests = sanitizeCompletedQuests([
          ...ship2.completedQuests,
          ...joinCompletedQuests
        ]);
      }
      if (opts.claimedTitles !== void 0 || opts.activeTitleId !== void 0) {
        const mergedTitles = sanitizeClaimedTitles([
          ...ship2.claimedTitles,
          ...joinClaimedTitles
        ]);
        ship2.claimedTitles = mergedTitles;
        ship2.activeTitleId = sanitizeActiveTitleId(
          opts.activeTitleId !== void 0 ? opts.activeTitleId : ship2.activeTitleId,
          mergedTitles
        );
      }
      if (opts.supplies !== void 0) {
        ship2.supplies = joinSupplies;
      }
      if (opts.bankSilver !== void 0) {
        ship2.bankSilver = Math.max(ship2.bankSilver, joinBankSilver);
      }
      if (opts.insuranceUntil !== void 0) {
        ship2.insuranceUntil = Math.max(ship2.insuranceUntil, joinInsuranceUntil);
      }
      if (opts.marqueKingdom !== void 0) {
        ship2.marqueKingdom = joinMarqueKingdom;
      }
    }
    return ship2;
  }
  const id = `p-${nextPlayerNum++}-${Math.random().toString(36).slice(2, 6)}`;
  let name = sanitizeName(opts.name);
  let color = sanitizeColor(opts.color);
  let uid = null;
  let stats = {
    treasuryGold: STARTER_TREASURY,
    notoriety: 0,
    shipsSunk: 0,
    hull: 1,
    cannon: 1,
    sail: 1
  };
  let ext = null;
  if (typeof opts.idToken === "string" && opts.idToken.length > 10) {
    const decoded = await verifyBearerToken(`Bearer ${opts.idToken}`);
    if (decoded) {
      try {
        const [p, loadedExt] = await Promise.all([
          loadOrCreateCaptainDoc(decoded.uid, name, color),
          loadCaptainExtendedSave(decoded.uid)
        ]);
        uid = decoded.uid;
        name = p.captainName;
        color = p.shipColor;
        stats = {
          treasuryGold: p.treasuryGold,
          notoriety: p.notoriety,
          shipsSunk: p.shipsSunk,
          hull: p.hullLevel,
          cannon: p.cannonLevel,
          sail: p.sailLevel
        };
        ext = loadedExt;
      } catch (err) {
        console.warn("Auth hydrate skipped:", err.message);
      }
    }
  }
  const ship = createShip({
    id,
    uid,
    name,
    color,
    kind: "player",
    treasuryGold: stats.treasuryGold,
    notoriety: stats.notoriety,
    shipsSunk: stats.shipsSunk,
    hullUpgrade: stats.hull,
    cannonUpgrade: stats.cannon,
    sailUpgrade: stats.sail,
    recruitedOfficers: joinOfficers,
    activeOfficerId: joinActiveOfficer,
    officerDeck: joinOfficerDeck,
    officerStars: joinOfficerStars,
    officerBonds: joinOfficerBonds,
    ownedFigureheads: joinFigureheads,
    activeFigureheadId: joinActiveFigurehead,
    shipCabins: joinCabins,
    cabinOfficers: joinCabinOfficers,
    portInvestments: joinPortInvestments,
    portAffinity: joinPortAffinity,
    kingdomAffinity: joinKingdomAffinity,
    sectAffinity: joinSectAffinity,
    completedQuests: joinCompletedQuests,
    claimedTitles: joinClaimedTitles,
    activeTitleId: joinActiveTitleId,
    supplies: joinSupplies,
    bankSilver: joinBankSilver,
    insuranceUntil: joinInsuranceUntil,
    marqueKingdom: joinMarqueKingdom
  });
  if (ext) {
    applyExtendedSaveToShip(ship, ext);
    ship.hp = ship.maxHp;
  }
  world.ships.set(id, ship);
  world.pendingEvents.push({
    type: "callout",
    x: ship.x,
    y: 0,
    z: ship.z,
    shipId: id,
    text: `${ship.name} \u63DA\u5E06\u99DB\u5165\u842C\u6D0B\uFF01`,
    textI18n: {
      "zh-TW": `${ship.name} \u63DA\u5E06\u99DB\u5165\u842C\u6D0B\uFF01`,
      "zh-CN": `${ship.name} \u626C\u5E06\u9A76\u5165\u4E07\u6D0B\uFF01`,
      en: `${ship.name} entered the Myriad Sea!`
    }
  });
  return ship;
}
function sanitizePortActionPayload(ship, raw) {
  if (!raw || typeof raw !== "object" || typeof raw.action !== "string") {
    return { ok: false, error: "Invalid port action." };
  }
  const src = raw;
  const actionStr = src.action;
  const payload = { ...src };
  if ((actionStr === "recruit_officer" || actionStr === "assign_officer" || actionStr === "promote_officer" || actionStr === "assign_cabin_officer") && payload.officerId !== void 0 && payload.officerId !== null && !isOfficerId(payload.officerId)) {
    return { ok: false, action: actionStr, error: "Unknown naval officer." };
  }
  if ((actionStr === "gift_officer" || actionStr === "spar_officer") && !isOfficerId(payload.officerId)) {
    return { ok: false, action: actionStr, error: "Unknown naval officer." };
  }
  if (actionStr === "assign_officer" && payload.officerSlot !== void 0 && !isOfficerSlot(payload.officerSlot)) {
    return { ok: false, action: actionStr, error: "Invalid officer deck slot." };
  }
  if ((actionStr === "buy_figurehead" || actionStr === "equip_figurehead") && payload.figureheadId !== void 0 && payload.figureheadId !== null && !isFigureheadId(payload.figureheadId)) {
    return { ok: false, action: actionStr, error: "Unknown ship figurehead." };
  }
  if (actionStr === "install_cabin") {
    if (!isCabinId(payload.cabinId)) {
      return { ok: false, action: actionStr, error: "Unknown ship cabin module." };
    }
    if (payload.cabinSlotIndex !== void 0) {
      const slotIdx = Number(payload.cabinSlotIndex);
      const maxSlots = SHIP_CLASSES[ship.shipClass]?.cabinSlots ?? 0;
      if (!Number.isInteger(slotIdx) || slotIdx < 0 || slotIdx >= maxSlots) {
        return { ok: false, action: actionStr, error: "Invalid cabin slot index." };
      }
      payload.cabinSlotIndex = slotIdx;
    }
  }
  if (actionStr === "assign_cabin_officer") {
    if (payload.cabinSlotIndex === void 0 || payload.cabinSlotIndex === null) {
      return { ok: false, action: actionStr, error: "Invalid cabin slot index." };
    }
    const slotIdx = Number(payload.cabinSlotIndex);
    const maxSlots = SHIP_CLASSES[ship.shipClass]?.cabinSlots ?? 0;
    if (!Number.isInteger(slotIdx) || slotIdx < 0 || slotIdx >= maxSlots) {
      return { ok: false, action: actionStr, error: "Invalid cabin slot index." };
    }
    payload.cabinSlotIndex = slotIdx;
    if (payload.officerId === void 0) {
      payload.officerId = null;
    }
  }
  if (actionStr === "bombard_port" || actionStr === "donate_port" || actionStr === "donate_sect" || actionStr === "sign_marque" || actionStr === "revoke_marque") {
    const rawPortId = src.portId;
    if (rawPortId !== void 0 && rawPortId !== null) {
      if (typeof rawPortId !== "string") {
        return { ok: false, action: actionStr, error: "Invalid port id." };
      }
      const trimmedPortId = rawPortId.trim();
      if (trimmedPortId.length > 0) {
        if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, trimmedPortId)) {
          return { ok: false, action: actionStr, error: "Unknown port." };
        }
        payload.portId = trimmedPortId;
      } else {
        delete payload.portId;
      }
    } else {
      delete payload.portId;
    }
  }
  if (actionStr === "donate_sect") {
    const rawSkillId = src.skillId;
    if (rawSkillId !== void 0 && rawSkillId !== null) {
      if (typeof rawSkillId !== "string") {
        return { ok: false, action: actionStr, error: "Invalid sect skill id." };
      }
      const trimmedSkillId = rawSkillId.trim();
      if (trimmedSkillId.length > 0) {
        if (!Object.prototype.hasOwnProperty.call(SECT_SKILLS, trimmedSkillId)) {
          return { ok: false, action: actionStr, error: "Unknown sect skill." };
        }
        payload.skillId = trimmedSkillId;
      } else {
        delete payload.skillId;
      }
    } else {
      delete payload.skillId;
    }
  }
  if (actionStr === "buy_escort") {
    if (!isEscortKind(payload.escortKind)) {
      return { ok: false, action: actionStr, error: "Invalid escort vessel type." };
    }
  }
  if (actionStr === "dismiss_escort" && payload.escortIndex !== void 0) {
    const idx = Number(payload.escortIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_ESCORTS) {
      return { ok: false, action: actionStr, error: "Invalid escort index." };
    }
    payload.escortIndex = idx;
  }
  if (actionStr === "dispatch_trade_route") {
    const rawRouteId = src.routeId;
    if (typeof rawRouteId !== "string") {
      return { ok: false, action: actionStr, error: "Invalid trade route." };
    }
    const trimmedRouteId = rawRouteId.trim();
    if (!trimmedRouteId || !Object.prototype.hasOwnProperty.call(TRADE_ROUTE_BY_ID, trimmedRouteId)) {
      return { ok: false, action: actionStr, error: "Unknown trade route." };
    }
    payload.routeId = trimmedRouteId;
    const rawOfficerId = src.officerId;
    if (rawOfficerId === void 0 || rawOfficerId === null || typeof rawOfficerId === "string" && rawOfficerId.trim() === "") {
      payload.officerId = null;
    } else if (!isOfficerId(rawOfficerId)) {
      return { ok: false, action: actionStr, error: "Unknown naval officer." };
    }
  }
  if (actionStr === "claim_title") {
    const rawTitleId = src.titleId;
    if (typeof rawTitleId !== "string" || !isCaptainTitleId(rawTitleId.trim())) {
      return { ok: false, action: actionStr, error: "Unknown captain title." };
    }
    payload.titleId = rawTitleId.trim();
  }
  if (actionStr === "equip_title") {
    const rawTitleId = src.titleId;
    if (rawTitleId === void 0 || rawTitleId === null || typeof rawTitleId === "string" && rawTitleId.trim() === "") {
      payload.titleId = null;
    } else if (typeof rawTitleId !== "string" || !isCaptainTitleId(rawTitleId.trim())) {
      return { ok: false, action: actionStr, error: "Unknown captain title." };
    } else {
      payload.titleId = rawTitleId.trim();
    }
  }
  if (actionStr === "bank_deposit" || actionStr === "bank_withdraw") {
    const rawAmount = src.amount;
    if (typeof rawAmount !== "number" && typeof rawAmount !== "string") {
      return { ok: false, action: actionStr, error: "Invalid silver amount." };
    }
    if (typeof rawAmount === "string" && rawAmount.trim() === "") {
      return { ok: false, action: actionStr, error: "Invalid silver amount." };
    }
    const amt = Number(rawAmount);
    if (!Number.isInteger(amt) || amt < 1 || amt > 1e7) {
      return { ok: false, action: actionStr, error: "Invalid silver amount." };
    }
    payload.amount = amt;
  }
  if (actionStr === "sign_marque" && src.kingdom !== void 0 && src.kingdom !== null && sanitizeMarqueKingdom(src.kingdom) === null) {
    return { ok: false, action: actionStr, error: "Invalid Letter of Marque kingdom." };
  }
  return { ok: true, payload };
}
function applyShipInputMessage(ship, msg) {
  if (typeof msg.rudder === "number") {
    ship.input.rudder = clampNumber(msg.rudder, -1, 1);
  }
  if (typeof msg.sailStepDelta === "number" && msg.sailStepDelta !== 0) {
    ship.input.sailStepDelta = msg.sailStepDelta > 0 ? 1 : -1;
  }
  if (msg.sailLevelTarget === 0 || msg.sailLevelTarget === 1 || msg.sailLevelTarget === 2) {
    ship.input.sailLevelTarget = msg.sailLevelTarget;
  }
  if (msg.firePort === true) ship.input.firePort = true;
  if (msg.fireStarboard === true) ship.input.fireStarboard = true;
  if (msg.fireAuto === true) ship.input.fireAuto = true;
  if (msg.brace === true) ship.input.brace = true;
  if (msg.useSkill === true) ship.input.useSkill = true;
  if (Boolean(msg.fireLongShot)) ship.input.fireLongShot = true;
  if (Boolean(msg.boardNearest)) ship.input.boardNearest = true;
  if (msg.ammoType === "round" || msg.ammoType === "chain" || msg.ammoType === "fire") {
    ship.input.ammoType = msg.ammoType;
  }
}
app.post("/api/mp/join", async (req, res) => {
  try {
    const ship = await createOrRefreshPlayer({
      existingId: typeof req.body?.playerId === "string" ? req.body.playerId : void 0,
      name: req.body?.name,
      color: req.body?.color,
      idToken: req.body?.idToken,
      shipClass: req.body?.shipClass,
      recruitedOfficers: req.body?.recruitedOfficers,
      activeOfficerId: req.body?.activeOfficerId,
      officerDeck: req.body?.officerDeck,
      officerStars: req.body?.officerStars,
      officerBonds: req.body?.officerBonds,
      ownedFigureheads: req.body?.ownedFigureheads,
      activeFigureheadId: req.body?.activeFigureheadId,
      shipCabins: req.body?.shipCabins,
      cabinOfficers: req.body?.cabinOfficers,
      portInvestments: req.body?.portInvestments,
      portAffinity: req.body?.portAffinity,
      kingdomAffinity: req.body?.kingdomAffinity,
      sectAffinity: req.body?.sectAffinity,
      completedQuests: req.body?.completedQuests,
      claimedTitles: req.body?.claimedTitles,
      activeTitleId: req.body?.activeTitleId,
      supplies: req.body?.supplies,
      bankSilver: req.body?.bankSilver,
      insuranceUntil: req.body?.insuranceUntil,
      marqueKingdom: req.body?.marqueKingdom
    });
    httpLastSeen.set(ship.id, Date.now());
    const snap = serializeWorld(world, []);
    res.json({ playerId: ship.id, eventSeq, snapshot: snap });
  } catch (err) {
    console.error("HTTP mp join failed:", err);
    res.status(500).json({ error: "Could not join ocean." });
  }
});
app.get("/api/mp/state", (req, res) => {
  const playerId = typeof req.query.playerId === "string" ? req.query.playerId : "";
  const since = Math.max(0, Number(req.query.since) || 0);
  if (playerId && world.ships.has(playerId)) {
    httpLastSeen.set(playerId, Date.now());
  }
  const events = recentEvents.filter((r) => r.seq > since).map((r) => r.event);
  res.json({
    eventSeq,
    snapshot: serializeWorld(world, events)
  });
});
app.post("/api/mp/input", (req, res) => {
  const playerId = typeof req.body?.playerId === "string" ? req.body.playerId : "";
  const ship = playerId ? world.ships.get(playerId) : void 0;
  if (!ship) {
    res.status(404).json({ error: "Unknown captain." });
    return;
  }
  httpLastSeen.set(playerId, Date.now());
  applyShipInputMessage(ship, req.body ?? {});
  res.json({ ok: true });
});
app.post("/api/mp/update-look", (req, res) => {
  const playerId = typeof req.body?.playerId === "string" ? req.body.playerId : "";
  const ship = playerId ? world.ships.get(playerId) : void 0;
  if (!ship) {
    res.status(404).json({ error: "Unknown captain." });
    return;
  }
  ship.name = sanitizeName(req.body?.name);
  ship.color = sanitizeColor(req.body?.color);
  res.json({ ok: true });
});
app.post("/api/mp/upgrade-guest", (req, res) => {
  const playerId = typeof req.body?.playerId === "string" ? req.body.playerId : "";
  const ship = playerId ? world.ships.get(playerId) : void 0;
  const kind = req.body?.kind;
  if (!ship || kind !== "hull" && kind !== "cannon" && kind !== "sail") {
    res.status(400).json({ error: "Invalid upgrade request." });
    return;
  }
  const result = applyUpgrade(ship, kind);
  if (result.ok && ship.uid) {
    void persistCaptainProgress(ship);
  }
  res.json({ kind, ...result });
});
app.post("/api/mp/action", (req, res) => {
  const playerId = typeof req.body?.playerId === "string" ? req.body.playerId : "";
  const ship = playerId ? world.ships.get(playerId) : void 0;
  if (!ship) {
    res.status(404).json({ ok: false, error: "Unknown captain." });
    return;
  }
  if (req.body?.type === "gather_supplies" || req.body?.payload?.type === "gather_supplies" || req.body?.payload?.action === "gather_supplies") {
    httpLastSeen.set(playerId, Date.now());
    const result2 = triggerGatherSupplies(world, playerId, Date.now());
    if (result2.ok && ship.uid) {
      void persistCaptainProgress(ship);
    }
    res.json({ ...result2, eventSeq, snapshot: serializeWorld(world, []) });
    return;
  }
  const sanitized = sanitizePortActionPayload(ship, req.body?.payload);
  if (!sanitized.ok) {
    res.status(400).json({ ok: false, error: sanitized.error });
    return;
  }
  const payload = sanitized.payload;
  httpLastSeen.set(playerId, Date.now());
  const result = applyPortAction(world, ship, payload);
  if (result.event) {
    recordEvents([result.event]);
  }
  if (result.ok && ship.uid) {
    void persistCaptainProgress(ship);
  }
  res.json({ ...result, eventSeq, snapshot: serializeWorld(world, []) });
});
var TICK_MS = 50;
var lastTickAt = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min((now - lastTickAt) / 1e3, 0.1);
  lastTickAt = now;
  for (const [id, lastAt] of httpLastSeen.entries()) {
    if (now - lastAt > 2e4) {
      const s = world.ships.get(id);
      if (s && s.uid) void persistCaptainProgress(s);
      world.ships.delete(id);
      httpLastSeen.delete(id);
    }
  }
  const events = stepSimulation(world, dt, {
    onCargoBanked: (ship) => {
      if (ship.uid) void persistCaptainProgress(ship);
    },
    onShipSunk: (attacker) => {
      if (attacker && attacker.uid) void persistCaptainProgress(attacker);
    },
    onCaptainStateChanged: (s) => {
      if (s.uid) void persistCaptainProgress(s);
    }
  });
  if (events.length > 0) recordEvents(events);
  if (wss.clients.size > 0) {
    const snap = serializeWorld(world, events);
    const payload = JSON.stringify({ type: "snapshot", snapshot: snap });
    for (const client of wss.clients) {
      if (client.readyState === import_ws.WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
}, TICK_MS);
var port = Number(process.env.PORT) || 8080;
var host = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
server.listen(port, host, () => {
  console.log(`Tides of the Free Sea listening on http://localhost:${port}`);
});

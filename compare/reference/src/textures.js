import * as THREE from 'three';
import { canvasTexture, JP_FONT, SERIF_FONT, seeded } from './common.js';

const ANISO = 8;

export function stationSignTexture() {
  return canvasTexture(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f4f0e4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#244e3c';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#1b3b2d';
    ctx.font = `bold 84px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('雪見ヶ丘', w / 2, 78);
    ctx.font = `bold 24px ${JP_FONT}`;
    ctx.fillStyle = '#4a5a52';
    ctx.fillText('YUKIMIGAOKA   ·   雪見線', w / 2, 146);
    // small snowflake marks
    ctx.fillStyle = '#244e3c';
    for (const x of [46, w - 46]) {
      ctx.beginPath(); ctx.arc(x, 96, 6, 0, Math.PI * 2); ctx.fill();
    }
  }, { anisotropy: ANISO });
}

export function stationBoardTexture() {
  return canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1e3d30';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8dfc8'; ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#f7f2e4';
    ctx.font = `bold 62px ${SERIF_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('雪見ヶ丘駅', w / 2, 64);
  }, { anisotropy: ANISO });
}

export function timetableTexture() {
  return canvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f6f0df'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#4a4036'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#244e3c'; ctx.fillRect(12, 12, w - 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = `bold 22px ${JP_FONT}`;
    ctx.textAlign = 'center'; ctx.fillText('時刻表  雪見線', w / 2, 41);
    ctx.fillStyle = '#3a3530'; ctx.font = `bold 14px ${JP_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('平日 · 下り（幌内方面）', 22, 78);
    ctx.strokeStyle = '#c7bc9f'; ctx.lineWidth = 1;
    const rows = ['23:08  △final', '22:14', '21:20', '20:26', '19:32', '18:38', '17:44', '16:50', '15:56', '14:02'];
    rows.forEach((r, i) => {
      const y = 102 + i * 26;
      ctx.fillStyle = i === 0 ? '#b5382f' : '#39332c';
      ctx.font = `${i === 0 ? 'bold ' : ''}16px ${JP_FONT}`;
      ctx.fillText(r, 32, y);
      ctx.beginPath(); ctx.moveTo(20, y + 9); ctx.lineTo(w - 20, y + 9); ctx.stroke();
    });
    ctx.fillStyle = '#726958'; ctx.font = '11px ' + JP_FONT;
    ctx.fillText('※ 冬季は減便運転', 24, h - 22);
  }, { anisotropy: ANISO });
}

export function posterTexture(kind = 0) {
  return canvasTexture(192, 288, (ctx, w, h) => {
    if (kind === 0) {
      ctx.fillStyle = '#dfeaf4'; ctx.fillRect(0, 0, w, h);
      // sky + mountain
      const g = ctx.createLinearGradient(0, 0, 0, 190);
      g.addColorStop(0, '#3d6c9c'); g.addColorStop(1, '#cfe2f2');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, 200);
      ctx.fillStyle = '#f7fbff';
      ctx.beginPath(); ctx.moveTo(0, 190); ctx.lineTo(55, 110); ctx.lineTo(105, 175);
      ctx.lineTo(145, 95); ctx.lineTo(w, 180); ctx.lineTo(w, 210); ctx.lineTo(0, 210); ctx.fill();
      ctx.fillStyle = '#e6f0f8'; ctx.fillRect(0, 190, w, 98);
      ctx.fillStyle = '#244e3c'; ctx.font = `bold 26px ${SERIF_FONT}`;
      ctx.textAlign = 'center'; ctx.fillText('雪の郷', w / 2, 236);
      ctx.fillStyle = '#5c6d78'; ctx.font = `13px ${JP_FONT}`;
      ctx.fillText('冬の温泉めぐり', w / 2, 262);
    } else if (kind === 1) {
      ctx.fillStyle = '#f6e7c8'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c84a42';
      ctx.beginPath(); ctx.arc(w / 2, 112, 58, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff4dd';
      ctx.beginPath(); ctx.arc(w / 2, 112, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b54338'; ctx.font = `bold 34px ${SERIF_FONT}`;
      ctx.textAlign = 'center'; ctx.fillText('熱', w / 2, 124);
      ctx.fillStyle = '#3a332b'; ctx.font = `bold 20px ${JP_FONT}`;
      ctx.fillText('あったかい', w / 2, 216);
      ctx.font = `14px ${JP_FONT}`;
      ctx.fillText('雪見ヶ丘 特産', w / 2, 248);
    } else {
      ctx.fillStyle = '#e4ede1'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#244e3c';
      ctx.fillRect(0, 0, w, 40);
      ctx.fillStyle = '#fff'; ctx.font = `bold 18px ${JP_FONT}`;
      ctx.textAlign = 'center'; ctx.fillText('ご案内 · お知らせ', w / 2, 27);
      ctx.fillStyle = '#3a3a34'; ctx.textAlign = 'left';
      ctx.font = `13px ${JP_FONT}`;
      const lines = ['・终電 23:08 発', '・降雪時は徐行', '・駅前 除雪協力', '・落とし物は', '　駅事務室へ', '・暖炉 ご自由に', '・冬期 足元注意'];
      lines.forEach((l, i) => ctx.fillText(l, 18, 72 + i * 28));
      ctx.strokeStyle = '#b8c5b3'; ctx.lineWidth = 1;
      ctx.strokeRect(10, 50, w - 20, h - 62);
    }
  }, { anisotropy: ANISO });
}

export function vendingTexture() {
  return canvasTexture(320, 448, (ctx, w, h) => {
    ctx.fillStyle = '#eef4fa'; ctx.fillRect(0, 0, w, h);
    // top bright sign
    ctx.fillStyle = '#d94b43'; ctx.fillRect(0, 0, w, 62);
    ctx.fillStyle = '#fff'; ctx.font = `bold 34px ${JP_FONT}`;
    ctx.textAlign = 'center'; ctx.fillText('あたたかい飲物', w / 2, 43);
    // display shelves
    ctx.fillStyle = '#cdd9e5'; ctx.fillRect(14, 74, w - 28, 250);
    const cols = ['#d9534f', '#e8a33d', '#4b86b4', '#3d8b68', '#e2d6b8', '#c75b8a'];
    for (let row = 0; row < 4; row++) {
      const y = 88 + row * 60;
      for (let c = 0; c < 5; c++) {
        const x = 26 + c * 56;
        ctx.fillStyle = cols[(row * 5 + c) % cols.length];
        ctx.fillRect(x, y, 28, 42);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(x + 4, y + 14, 20, 10);
        ctx.fillStyle = '#8c98a6';
        ctx.fillRect(x + 4, y + 40, 20, 4);
      }
      ctx.fillStyle = '#7b8795';
      ctx.fillRect(14, y + 48, w - 28, 5);
      ctx.fillStyle = '#eef4fa';
      ctx.fillRect(14, y + 54, w - 28, 6);
    }
    // price buttons + pickup
    ctx.fillStyle = '#2d3c4a'; ctx.fillRect(14, 336, w - 28, 34);
    ctx.fillStyle = '#ffd37a';
    for (let c = 0; c < 5; c++) ctx.fillRect(28 + c * 56, 344, 28, 18);
    ctx.fillStyle = '#33414f'; ctx.fillRect(44, 384, w - 88, 48);
    ctx.fillStyle = '#1c2630'; ctx.fillRect(54, 392, w - 108, 32);
  }, { anisotropy: ANISO });
}

export function ticketMachineTexture() {
  return canvasTexture(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d9dee3'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2b5c48'; ctx.fillRect(10, 10, w - 20, 40);
    ctx.fillStyle = '#fff'; ctx.font = `bold 20px ${JP_FONT}`;
    ctx.textAlign = 'center'; ctx.fillText('切符売場', w / 2, 37);
    ctx.fillStyle = '#25323f'; ctx.fillRect(22, 64, w - 44, 58);
    ctx.fillStyle = '#ffcb78'; ctx.font = `bold 24px ${JP_FONT}`;
    ctx.fillText('¥ 180', w / 2, 102);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#8b96a2';
      ctx.fillRect(26 + c * 48, 138 + r * 30, 36, 22);
    }
    ctx.fillStyle = '#2a3542'; ctx.fillRect(26, 232, 60, 10);
  }, { anisotropy: ANISO });
}

export function routeMapTexture() {
  return canvasTexture(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f7f2e6'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c9bda6'; ctx.lineWidth = 2; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#244e3c'; ctx.font = `bold 18px ${JP_FONT}`;
    ctx.fillText('雪見線 路線図', 18, 30);
    ctx.strokeStyle = '#2d6b50'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(36, 108); ctx.lineTo(476, 108); ctx.stroke();
    const stops = ['函館', '湯の川', '雪見ヶ丘', '松の原', '幌内'];
    stops.forEach((s, i) => {
      const x = 52 + i * 102;
      ctx.fillStyle = i === 2 ? '#c84a42' : '#f7f2e6';
      ctx.beginPath(); ctx.arc(x, 108, i === 2 ? 11 : 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#244e3c'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#38342e'; ctx.font = `${i === 2 ? 'bold ' : ''}14px ${JP_FONT}`;
      ctx.textAlign = 'center'; ctx.fillText(s, x, 144);
    });
    ctx.fillStyle = '#a85047'; ctx.font = `13px ${JP_FONT}`;
    ctx.textAlign = 'right'; ctx.fillText('● 現在地', w - 18, 30);
  }, { anisotropy: ANISO });
}

export function tramAdTexture(kind = 0) {
  return canvasTexture(320, 160, (ctx, w, h) => {
    if (kind === 0) {
      ctx.fillStyle = '#f6e9c8'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c74b42'; ctx.fillRect(0, 0, w, 26);
      ctx.fillStyle = '#fff'; ctx.font = `bold 16px ${JP_FONT}`;
      ctx.textAlign = 'center'; ctx.fillText('雪見ヶ丘 · 冬の味覚', w / 2, 19);
      ctx.fillStyle = '#4b3628'; ctx.font = `bold 36px ${SERIF_FONT}`;
      ctx.fillText('あつあつ', w / 2, 86);
      ctx.fillStyle = '#9c4a3a'; ctx.font = `17px ${JP_FONT}`;
      ctx.fillText('焼き芋  ¥250', w / 2, 126);
    } else {
      ctx.fillStyle = '#dce9f2'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#285886'; ctx.fillRect(0, 0, w, 26);
      ctx.fillStyle = '#fff'; ctx.font = `bold 16px ${JP_FONT}`;
      ctx.textAlign = 'center'; ctx.fillText('北海道  Winter Pass', w / 2, 19);
      ctx.fillStyle = '#285886'; ctx.font = `bold 30px ${SERIF_FONT}`;
      ctx.fillText('雪国の旅へ', w / 2, 88);
      ctx.fillStyle = '#557085'; ctx.font = `15px ${JP_FONT}`;
      ctx.fillText('一日乗車券 ご利用ください', w / 2, 128);
    }
    ctx.strokeStyle = '#b9ac92'; ctx.lineWidth = 3; ctx.strokeRect(2, 2, w - 4, h - 4);
  }, { anisotropy: ANISO });
}

export function destinationTexture() {
  return canvasTexture(256, 80, (ctx, w, h) => {
    ctx.fillStyle = '#1b2820'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe6a4';
    ctx.font = `bold 34px ${JP_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('雪見ヶ丘', w / 2, 30);
    ctx.font = `bold 15px ${JP_FONT}`;
    ctx.fillText('YUKIMIGAOKA', w / 2, 62);
    ctx.strokeStyle = '#d4c08a'; ctx.lineWidth = 3; ctx.strokeRect(4, 4, w - 8, h - 8);
  }, { anisotropy: ANISO });
}

export function clockFaceTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f7f2e3';
    ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a352d'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = '#2b2822';
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2 - Math.PI / 2;
      const r0 = i % 5 === 0 ? 96 : 108;
      ctx.lineWidth = i % 5 === 0 ? 4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b2822';
    ctx.font = `bold 20px ${JP_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [n, a] of [['12', 0], ['3', Math.PI / 2], ['6', Math.PI], ['9', -Math.PI / 2]]) {
      ctx.fillText(n, 128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78);
    }
    ctx.fillStyle = '#8a7e68'; ctx.font = `12px ${JP_FONT}`;
    ctx.fillText('雪見駅', 128, 174);
  }, { anisotropy: ANISO });
}

export function lostAndFoundTexture() {
  return canvasTexture(160, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f4eedc'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5d4d3a'; ctx.lineWidth = 3; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#4a3929'; ctx.font = `bold 24px ${JP_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('落とし物', w / 2, h / 2);
  }, { anisotropy: ANISO });
}

export function crossingSignTexture() {
  return canvasTexture(192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f6e06a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2b2b26'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#2b2b26';
    ctx.beginPath(); ctx.moveTo(96, 34); ctx.lineTo(146, 98); ctx.lineTo(118, 98);
    ctx.lineTo(118, 158); ctx.lineTo(74, 158); ctx.lineTo(74, 98); ctx.lineTo(46, 98);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6e06a';
    ctx.font = `bold 24px ${JP_FONT}`; ctx.textAlign = 'center';
    ctx.fillText('踏切', 96, 148);
  }, { anisotropy: ANISO });
}

export function snowGroundTexture() {
  const rand = seeded(77);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e9f1ff'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = rand() * w, y = rand() * h, r = 1 + rand() * 8;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(180,204,238,0.14)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
}

export function woodTexture() {
  const rand = seeded(21);
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8a6448'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const y = rand() * h;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(60,38,24,0.16)' : 'rgba(210,170,125,0.12)';
      ctx.lineWidth = 0.6 + rand() * 2;
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (rand() - 0.5) * 8, w * 0.7, y + (rand() - 0.5) * 8, w, y);
      ctx.stroke();
    }
  });
}

// Baixa do Poly Haven (domínio público, CC0) os modelos e texturas que montam a cafeteria. Uso: node cenario/baixar.js [medir]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const FONTE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fonte');
export const MODELOS = `sofa_03 GreenChair_01 ArmChair_01 modern_arm_chair_01 mid_century_lounge_chair Ottoman_01 throw_pillows_01 dining_chair_02 bar_chair_round_01
round_wooden_table_01 coffee_table_round_01 gothic_coffee_table side_table_tall_01 vintage_grandfather_clock_01 mantel_clock_01 Chandelier_01 lantern_chandelier_01 Lantern_01 hanging_industrial_lamp industrial_wall_sconce
potted_plant_01 potted_plant_02 potted_plant_04 pachira_aquatica_01 standing_chalkboard_01 fancy_picture_frame_01 fancy_picture_frame_02 hanging_picture_frame_01 book_encyclopedia_set_01
tea_set_01 dutch_ship_medium marble_bust_01 Camera_01 rubber_duck_toy chess_set wine_barrel_01 vintage_wooden_drawer_01 brass_candleholders wooden_ladder vintage_cabinet_01 GothicCommode_01
street_lamp_01 planter_box_01 round_spectacles stationery_supplies painted_wooden_bench CashRegister_01 classic_laptop croissant carrot_cake strawberry_chocolate_cake vintage_electric_kettle brass_vase_02 wooden_bowl_01`.split(/\s+/);
export const TEXTURAS = `old_wood_floor wood_floor_worn dark_wood smoked_walnut_veneer rosewood_veneer1 dark_paneled_wood red_brick_03 dark_brick_wall old_stone_wall stone_wall_04 cobblestone_floor_08 brown_leather velour_velvet fabric_pattern_07 yellow_plaster`.split(/\s+/);
const j = async u => { const r = await fetch(u, { headers: { 'user-agent': 'cafe-asset-fetch/1.0' } }); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };
const fila = [...MODELOS, ...TEXTURAS.map(t => "#" + t)], medir = process.argv[2] === 'medir'; let total = 0;
async function um() {
  for (let id; (id = fila.shift());) {
    if (id[0] === "#") { // textura: cor, relevo e brilho
      const t = id.slice(1), f = await j("https://api.polyhaven.com/files/" + t); for (const [k, n] of [["Diffuse", "cor"], ["nor_gl", "nor"], ["arm", "arm"]]) { const q = f[k]?.["1k"]?.jpg; if (!q) { console.log("sem", t, k); continue; } total += q.size; if (medir) continue; const p = path.join(FONTE, "texturas", `${t}_${n}.jpg`); fs.mkdirSync(path.dirname(p), { recursive: true }); if (!fs.existsSync(p)) fs.writeFileSync(p, Buffer.from(await (await fetch(q.url)).arrayBuffer())); } console.log("ok", t); continue;
    }
    const g = (await j('https://api.polyhaven.com/files/' + id)).gltf?.['1k']?.gltf; if (!g) { console.log('sem 1k:', id); continue; }
    const L = [[id + '.gltf', g], ...Object.entries(g.include ?? {})], s = L.reduce((a, [, f]) => a + f.size, 0); total += s;
    if (medir) { console.log(id, (s / 1e6).toFixed(1)); continue; }
    for (const [n, f] of L) { const p = path.join(FONTE, id, n); if (!path.resolve(p).startsWith(FONTE)) throw new Error('caminho estranho ' + n); if (fs.existsSync(p) && fs.statSync(p).size === f.size) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.from(await (await fetch(f.url)).arrayBuffer())); }
    console.log('ok', id);
  }
}
await Promise.all(Array.from({ length: 6 }, um)); console.log('total', (total / 1e6).toFixed(0) + ' MB');

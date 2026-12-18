// Hierarchical edge bundling in cylindrical space. Junctions route connections
// only. The only selectable points are the original graph records.
export function arbor(nodes, edges, charter) {
  const joints = [];
  let seed = 783;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const vary = () => random() - .5;
  function joint(parent, x, y, z) {
    const p = {parent,x,y,z, count:0, active:false};
    joints.push(p);
    return p;
  }
  function extend(p, bearing, length, rise) {
    return joint(p,p.x+length*Math.cos(bearing),p.y+rise,p.z+length*Math.sin(bearing));
  }
  const centre = charter.tip = joint(null,0,.075,0);
  const shoulder = joint(centre,-.016,-.135,.018);
  const base = joint(centre,.013,.298,-.009);
  const leader = joint(shoulder,.012,-.224,.007);
  const spire = joint(leader,.027,-.322,-.016);
  const tap = joint(base,.002,.419,.014);
  const deep = joint(tap,-.014,.553,.021);
  const groups = new Map();
  nodes.forEach((n,i) => {
    n.delay = n === charter ? 0 : (i*.618034)%1;
    if (n === charter) return;
    const group = n.group ?? ((n.article || i+1)-1)%15;
    const key = group + (n.root ? 15 : 0);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(n);
  });

  // Split contiguous records at every generation. Unequal daughter lengths
  // give each limb a leader and smaller secondary shoots.
  function divide(items, p, bearing, pitch, length, root) {
    if (items.length === 1) {
      items[0].tip = p;
      return;
    }
    const split = Math.max(1,Math.min(items.length-1,Math.round(items.length*(.5+.24*vary()))));
    const side = random()<.5 ? 1 : -1;
    for (const [i, subset] of [items.slice(0,split),items.slice(split)].entries()) {
      const turn = (i ? -side : side)*(.38+random()*.85);
      const direction = bearing + turn;
      const slope = root
        ? pitch*.49 + (i ? -.12 : .87) + vary()*1.1
        : pitch*.45 + (i ? -.48 : .59) + vary()*.93;
      const size = length*(.82+.38*random())*(i ? .79 : 1);
      const distance = size*Math.cos(slope);
      const dy = size*Math.sin(slope)*(root ? 1 : -1);
      const elbow = extend(p,bearing+turn*.39,distance*.48,dy*.35+vary()*size*.24);
      const next = extend(elbow,direction,distance*.52,dy*.65);
      divide(subset,next,direction,slope,length*.71,root);
    }
  }

  for (const root of [false,true]) {
    for (let i=0;i<5;i++) {
      const bearing = i*2.399963+(root ? .7 : 0);
      const upright = i === 4;
      const run = (upright ? .055 : .17+random()*.12)*(root ? .79 : 1);
      const origin = root ? [base,tap,base,tap,deep][i]
        : [shoulder,leader,shoulder,leader,spire][i];
      const bend = extend(origin,bearing+.34,run*.38,root ? .026 : -.125);
      const limb = extend(bend,bearing-.14,run*.62,root ? (upright ? .082 : .045) : -.08-i*.038);
      for (let j=0;j<3;j++) {
        const members = groups.get(i*3+j+(root ? 15 : 0));
        if (!members?.length) continue;
        const dir = bearing+(j-1)*.94+vary()*.44;
        const steep = upright || j === 1;
        const reach = ((steep ? .085 : .2)+random()*.08)*(root ? .64 : 1);
        const drop = root ? (steep ? .115 : .036) : (steep ? -.235 : -.09);
        const fork = extend(limb,dir+.28,reach*.45,drop*.28);
        const stem = extend(fork,dir,reach*.55,drop*.72);
        const leaves = [];
        for (const n of members) {
          if (n.hub) n.tip = stem;
          else if (n.clause) n.tip = fork;
          else leaves.push(n);
        }
        if (leaves.length) divide(leaves,stem,dir,steep ? 1.1 : .1,root ? .089 : .148,root);
      }
    }
  }
  // Fit the complete swept volume so rotation cannot clip an outer twig.
  const radius = Math.max(...joints.map(p => Math.hypot(p.x,p.z)));
  const low = Math.max(...joints.map(p => p.y));
  const high = Math.min(...joints.map(p => p.y));
  for (const p of joints) {
    p.y = p.y < 0 ? p.y/(-high) : p.y/low;
    p.x /= radius;
    p.z /= radius;
  }
  const ancestors = p => {
    const path = [];
    for (;p;p=p.parent) path.push(p);
    return path;
  };
  for (const edge of edges) {
    const left = ancestors(edge[0].tip), right = ancestors(edge[1].tip);
    while (left.length>1 && right.length>1 && left.at(-2) === right.at(-2)) {
      left.pop();
      right.pop();
    }
    edge.path = [...left,...right.slice(0,-1).reverse()];
    edge.segments = left.slice(0,-1).concat(right.slice(0,-1));
  }
  return {
    project(angle,scaleX) {
      const c = Math.cos(angle), s = Math.sin(angle);
      for (const p of joints) {
        p.u = (p.x*c-p.z*s)*scaleX;
        p.depth = p.x*s+p.z*c;
        p.count = 0;
        p.active = false;
      }
    },
    // At full convergence every shared segment is stroked once. Its width
    // depends on the visible links passing through it, including after search.
    paint(ctx, strands, hover, gold, cx, cy, sx, sy) {
      for (const edge of strands) {
        const active = hover === edge[0] || hover === edge[1];
        for (const p of edge.segments) {
          p.count++;
          if (active) p.active = true;
        }
      }
      ctx.strokeStyle = gold;
      ctx.lineCap = "round";
      for (const p of joints) {
        if (!p.count) continue;
        const q = p.parent;
        const size = .43+(p.y > base.y ? .155 : .265)*Math.sqrt(p.count);
        ctx.lineWidth = (p.active ? Math.max(1.6,size) : size)*Math.sqrt(sy/245);
        ctx.globalAlpha = p.active ? 1 : hover ? .12 : .59+.21*p.depth;
        ctx.beginPath();
        ctx.moveTo(cx+p.u*sx, cy+p.y*sy);
        ctx.lineTo(cx+q.u*sx, cy+q.y*sy);
        ctx.stroke();
      }
    }
  };
}

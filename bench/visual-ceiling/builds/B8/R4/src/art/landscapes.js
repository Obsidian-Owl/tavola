// Original illustrations, drawn once into the bundled images. Coordinates in points.
const moonlight = {
  // Hills, field paths and the warm windows of the farmhouse.
  '#c3cf93': '#517f78',
  '#91b188': '#356365',
  '#719878': '#285251',
  '#b8c869': '#41716a',
  '#89aa58': '#2d5758',
  '#e3d479': '#528975',
  '#a5ae46': '#23534f',
  '#49745b': '#133f43',
  '#386950': '#103e41',
  '#2e624e': '#0d2d35',
  '#426e42': '#12373b',
  '#244e3b': '#081f2b',
  '#ffedac': '#99c4a6',
  '#fff2c4': '#adc9b9',
  '#b4482b': '#803e38',
  '#bf7751': '#83504f',
  '#543c29': '#ffd574',
  '#5d4231': '#ffe09c',
  // Snow, pine forests and the lake.
  '#a8c9bf': '#587fa4',
  '#71a6a6': '#477e9c',
  '#497f8b': '#224662',
  '#91b9b1': '#6c9eb0',
  '#58989a': '#447994',
  '#286275': '#173753',
  '#98c5b9': '#83b4c5',
  '#82b5ad': '#5787a6',
  '#508e96': '#375477',
  '#95bdb3': '#679db3',
  '#fff7d9': '#dcf7ff',
  '#b4d7ce': '#7ca1c6',
  '#397d82': '#305976',
  '#82b8aa': '#41728c',
  '#257070': '#224865',
  '#185759': '#12334a',
  '#15565a': '#12334a',
  '#0d4549': '#0a2539',
  '#0b3e45': '#0d263b',
  '#0a373b': '#061928',
  '#082f34': '#061a29',
  '#a1d6bd': '#68b2c6',
  '#329898': '#1e5479',
  '#fff2b3bd': '#dbffffbf',
  // Sandstone, river and silhouettes.
  '#edaf79': '#a26a79',
  '#e3905b': '#724760',
  '#db7646': '#a2606e',
  '#bc5d43': '#643655',
  '#db6e36': '#b46165',
  '#a54431': '#53294c',
  '#dd7741': '#ae5f6d',
  '#a7432b': '#63304c',
  '#ad452a': '#713555',
  '#893c24': '#421f3f',
  '#c95e33': '#753a58',
  '#ffb461': '#b96c77',
  '#ffe1a0': '#ffbd99',
  '#a43f29': '#572945',
  '#732d24': '#311e38',
  '#492320': '#151629',
}

export function landscape(scene, canvas, night = false) {
  const tone = (colour) =>
    night && typeof colour === 'string' ? (moonlight[colour] ?? colour) : colour
  const c = canvas.getContext('2d')
  const w = 360,
    h = 220,
    scale = canvas.width / w
  c.scale(scale, scale)
  let seed = 1023
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const between = (min, max) => min + (max - min) * rnd()
  function grad(x, y, x2, y2, ...colours) {
    const g = c.createLinearGradient(x, y, x2, y2)
    colours.forEach((s, i) => g.addColorStop(i / (colours.length - 1), tone(s)))
    return g
  }
  function paint(colour) {
    c.fillStyle = tone(colour)
    c.fill()
  }
  function dot(x, y, r, colour, ry = r) {
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2)
    paint(colour)
  }
  function rect(x, y, dx, dy, colour) {
    c.fillStyle = tone(colour)
    c.fillRect(x, y, dx, dy)
  }
  function polygon(colour, points) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    paint(colour)
  }
  function broken(a, b, rough) {
    const [x, y] = a,
      [u, v] = b
    const d = Math.hypot(u - x, v - y)
    if (d < 1.2) return [a]
    const k = between(-rough, rough)
    const m = [(x + u) / 2 + k * (v - y), (y + v) / 2 - k * (u - x)]
    return [...broken(a, m, rough), ...broken(m, b, rough)]
  }
  function edge(points, rough) {
    return points
      .slice(1)
      .flatMap((b, i) => broken(points[i], b, rough))
      .concat([points.at(-1)])
  }
  function ridge(colour, points, rough = 0.085) {
    const line = edge(points, rough)
    polygon(colour, [...line, [line.at(-1)[0], 230], [line[0][0], 230]])
    return line
  }
  function pines(points, height, colour, density = 0.7) {
    for (const [x, y] of points) {
      if (rnd() > density) continue
      const size = between(0.3, 1.15) * height
      const shade = typeof colour === 'string' ? colour : colour[Math.floor(rnd() * colour.length)]
      rect(x - size * 0.012, y - size, size * 0.024, size * 1.08, shade)
      for (const side of [-1, 1]) {
        const branches = [[x, y - size]]
        for (let t = 0.05; t < 1; t += between(0.018, 0.065)) {
          const breadth = (0.022 + t * 0.16) * size * side
          branches.push(
            [x + breadth * between(0.65, 1.3), y - size + t * size],
            [x + breadth * between(0.12, 0.74), y - size + (t - 0.03) * size],
          )
        }
        polygon(shade, [...branches, [x, y]])
      }
    }
  }
  function sky(top, horizon, sun, sx, sy, r, bird, flight) {
    if (night) {
      const [midnight, dusk, glow] = {
        starter: ['#0d2630', '#388183', '#ffeca1'],
        team: ['#102344', '#3680ac', '#e2fcff'],
        business: ['#221d3d', '#b65975', '#ffda96'],
      }[scene]
      rect(0, 0, w, h, grad(240, 12, 268, 154, midnight, dusk))
      const halo = c.createRadialGradient(sx, sy, 14, sx, sy, 85)
      halo.addColorStop(0, glow + '68')
      halo.addColorStop(1, glow + '00')
      rect(0, 0, w, h, halo)
      dot(sx, sy, r * 0.8, glow)
      const state = seed
      for (let i = 0; i < 110; i++) {
        const x = between(0, w),
          y = between(0, 125)
        if (Math.hypot(x - sx, y - sy) < r || (x < 206 && y > 12)) continue
        dot(x, y, between(0.25, 0.85), i % 3 ? '#ffffff70' : '#fffce5df')
        if (i % 9 === 0) {
          dot(x, y, 0.38, glow, 2.6)
          dot(x, y, 2.2, glow, 0.38)
        }
      }
      seed = state
    } else {
      rect(0, 0, w, h, grad(250, 0, 230, 154, top, horizon))
      dot(sx, sy, r, sun)
    }
    for (let i = 0; i < 25; i++) {
      const x = between(80, 390),
        y = between(48, 133),
        a = between(4, 44)
      polygon(
        night ? '#d3e9ff20' : '#fffef280',
        edge(
          [
            [x - a, y],
            [x - a * 0.2, y - between(0, 2)],
            [x, y - between(0.3, 4)],
            [x + a, y],
          ],
          0.031,
        ),
      )
    }
    if (night) {
      rect(0, 0, w, h, grad(115, 60, 240, 110, '#08162794', '#09162600'))
      return
    }
    rect(0, 0, w, h, grad(76, 105, 264, 113, '#fffef4b8', '#fffef484', '#fffef400'))
    for (const [x, y, s, tilt] of flight) {
      c.save()
      c.translate(x + (scene === 'starter' ? 0 : 30), y + 1)
      c.scale(s, s)
      c.rotate(tilt)
      c.beginPath()
      c.moveTo(-6, -2)
      c.quadraticCurveTo(-2, -2.6, 0, -0.5)
      c.quadraticCurveTo(2.3, -3.2, 6, -2.3)
      c.quadraticCurveTo(2, -1.4, 0, 1.1)
      c.quadraticCurveTo(-2, -1.2, -6, -2)
      paint(bird)
      c.restore()
    }
  }
  if (scene === 'starter') {
    sky('#e4eed5', '#fff5c8', '#ffcb63', 277, 96, 24, '#425641', [
      [208, 76, 0.8, 0.25],
      [225, 66, 1, -0.25],
      [237, 78, 0.58, -0.35],
    ])
    ridge('#c3cf93', [
      [-4, 159],
      [76, 146],
      [101, 150],
      [165, 140],
      [173, 142],
      [230, 122],
      [265, 132],
      [315, 107],
      [365, 82],
    ])
    ridge('#91b188', [
      [-2, 156],
      [71, 158],
      [132, 150],
      [187, 154],
      [218, 141],
      [249, 143],
      [300, 132],
      [343, 138],
      [363, 134],
    ])
    ridge(
      '#719878',
      [
        [-2, 163],
        [76, 166],
        [171, 162],
        [229, 159],
        [277, 143],
        [293, 145],
        [346, 119],
        [365, 117],
      ],
      0.055,
    )
    function cypress(x, y, s, base) {
      rect(x - s * 0.035, y - s * 0.35, s * 0.07, s * 0.38, base)
      for (let a = 0.12; a < 0.99; a += 0.025) {
        const r = Math.sin(a * Math.PI) ** 0.64 * s * 0.094 * between(0.65, 1.25)
        dot(x + between(-0.015, 0.015) * s, y - s * a, r, base, r * 1.55)
      }
    }
    const hill = ridge(
      '#b8c869',
      [
        [-1, 144],
        [56, 147],
        [107, 159],
        [181, 166],
        [243, 175],
        [365, 166],
      ],
      0.025,
    )
    for (const [x, y] of hill) if (rnd() < 0.05) cypress(x, y, between(3, 11), '#49745b')
    ridge(
      '#89aa58',
      [
        [0, 161],
        [89, 166],
        [146, 176],
        [270, 187],
        [363, 180],
      ],
      0.025,
    )
    const meadow = ridge(
      grad(245, 163, 258, 220, '#e3d479', '#a5ae46'),
      [
        [-2, 202],
        [70, 194],
        [135, 177],
        [211, 166],
        [262, 151],
        [314, 147],
        [366, 150],
      ],
      0.024,
    )
    for (const [x, y] of meadow)
      if ((x > 301 || x < 208) && rnd() < 0.13) cypress(x, y, between(3, 13), '#386950')
    for (const [x, y, s] of [
      [249, 156, 22],
      [256, 153, 31],
      [236, 158, 13],
      [299, 150, 19],
      [305, 150, 12],
      [322, 150, 30],
      [332, 150, 39],
      [339, 150, 24],
    ])
      cypress(x, y, s, '#2e624e')
    polygon('#fff2c4', [
      [263, 154],
      [263, 144],
      [269, 138],
      [275, 144],
      [275, 152],
    ])
    polygon('#bf7751', [
      [275, 144],
      [291, 143],
      [291, 150],
      [275, 152],
    ])
    polygon('#b4482b', [
      [261, 145],
      [269, 136],
      [286, 135],
      [293, 143],
      [275, 145],
      [269, 138],
    ])
    rect(266, 148, 2.8, 5, '#5d4231')
    rect(279, 146, 2, 2.7, '#543c29')
    rect(285, 145, 2, 2.7, '#543c29')
    rect(282, 132, 2.2, 5, '#904121')
    for (let i = 0; i < 600; i++) {
      const x = between(0, 360),
        y = between(155, 220)
      if (y > Math.max(153, 204 - x * 0.18)) dot(x, y, between(0.2, 4), '#79572935', 0.23)
    }
    c.beginPath()
    c.moveTo(270, 154)
    c.bezierCurveTo(174, 181, 355, 170, 110, 225)
    c.lineTo(169, 225)
    c.bezierCurveTo(355, 170, 192, 178, 270, 154)
    paint('#ffedac')
    const front = ridge(
      '#426e42',
      [
        [0, 169],
        [39, 173],
        [102, 194],
        [149, 214],
        [183, 224],
        [297, 192],
        [360, 183],
      ],
      0.035,
    )
    for (const [x, y] of front) if (rnd() < 0.34) dot(x, y, between(1, 5), '#426e42')
    ridge(
      '#244e3b',
      [
        [0, 198],
        [76, 210],
        [115, 221],
        [232, 223],
        [309, 207],
        [360, 191],
      ],
      0.045,
    )
    for (const [x, y, s] of [
      [12, 199, 46],
      [26, 202, 27],
      [46, 207, 24],
      [305, 210, 38],
      [316, 211, 28],
      [346, 204, 61],
      [357, 204, 51],
    ])
      cypress(x, y, s, '#244e3b')
  }
  if (scene === 'team') {
    sky('#bde3e5', '#fff3ca', '#ffb252', 242, 98, 25, '#254d57', [
      [168, 71, 0.65, 0.23],
      [185, 59, 1, -0.19],
      [199, 64, 0.55, -0.36],
    ])
    ridge('#a8c9bf', [
      [0, 150],
      [65, 142],
      [98, 156],
      [127, 150],
      [166, 152],
      [215, 113],
      [229, 126],
      [261, 105],
      [295, 133],
      [331, 104],
      [363, 110],
    ])
    function peak(x, y, s, base, shadow, lit) {
      const path = (list) => list.map(([a, b]) => [x + a * s, y + b * s])
      const spine = [
        [0, 0],
        [-6, 16],
        [0, 24],
        [-10, 40],
        [-11, 55],
        [-31, 79],
      ]
      const left = [
        [-119, 97],
        [-69, 54],
        [-51, 49],
        [-46, 42],
        [-33, 37],
        [-20, 19],
        [-17, 21],
        [0, 0],
      ]
      const right = [
        [0, 0],
        [17, 20],
        [25, 23],
        [38, 43],
        [46, 41],
        [100, 89],
      ]
      const l = edge(path(left), 0.115),
        r = edge(path(right), 0.12)
      polygon(base, [...l, ...r, [x, 199]])
      polygon(shadow, [...r, ...edge(path(spine), 0.11).reverse()])
      for (const [a, b] of l)
        if (rnd() < 0.1) {
          const v = between(6, 34) * s
          polygon(
            lit,
            edge(
              [
                [a, b],
                [a - v * 1.45, b + v * 1.36],
                [a - 5, b + 7],
                [a + 6, b + 5],
              ],
              0.11,
            ),
          )
        }
      polygon('#fff7d9', [
        ...l.filter(([a]) => a > x - 41 * s),
        ...edge(
          path([
            [0, 0],
            [-6, 15],
            [-3, 19],
            [-10, 28],
            [-8, 18],
            [-20, 37],
            [-18, 29],
            [-34, 47],
            [-25, 33],
            [-42, 43],
          ]),
          0.14,
        ),
      ])
      polygon('#b4d7ce', [
        ...r.filter(([a]) => a < x + 29 * s),
        ...edge(
          path([
            [29, 30],
            [15, 24],
            [10, 14],
            [5, 11],
            [8, 20],
            [0, 7],
            [-5, 13],
            [0, 0],
          ]),
          0.115,
        ),
      ])
    }
    peak(342, 89, 0.84, '#71a6a6', '#497f8b', '#91b9b1')
    peak(289, 68, 1.09, '#58989a', '#286275', '#98c5b9')
    peak(188, 130, 0.55, '#82b5ad', '#508e96', '#95bdb3')
    ridge(
      grad(0, 130, 0, 180, '#397d82', '#82b8aa'),
      [
        [0, 147],
        [61, 158],
        [93, 158],
        [176, 179],
        [258, 152],
        [286, 128],
        [301, 133],
        [352, 106],
        [362, 110],
      ],
      0.095,
    )
    const forests = ridge(
      '#257070',
      [
        [0, 149],
        [36, 151],
        [72, 160],
        [136, 174],
        [182, 184],
        [276, 167],
        [312, 149],
        [360, 139],
      ],
      0.05,
    )
    pines(forests, 8, '#257070')
    rect(0, 180, 360, 40, grad(0, 180, 0, 220, '#a1d6bd', '#329898'))
    for (let i = 0; i < 360; i++) {
      const y = between(180, 220),
        x = between(31, 316)
      rect(
        x,
        y,
        between(1, 20),
        between(0.15, 0.7),
        Math.abs(x - 198) < between(0, 2.4) * (y - 175) ? '#fff2b3bd' : '#12646851',
      )
    }
    for (const [points, z, colour] of [
      [
        [
          [0, 154],
          [63, 167],
          [93, 168],
          [126, 182],
          [184, 185],
        ],
        12,
        '#185759',
      ],
      [
        [
          [216, 188],
          [266, 176],
          [284, 174],
          [327, 155],
          [367, 139],
        ],
        20,
        '#15565a',
      ],
      [
        [
          [0, 169],
          [44, 176],
          [92, 193],
          [143, 198],
        ],
        24,
        '#0d4549',
      ],
      [
        [
          [239, 216],
          [304, 199],
          [338, 173],
          [363, 166],
        ],
        43,
        '#0b3e45',
      ],
      [
        [
          [0, 191],
          [73, 207],
          [99, 220],
        ],
        42,
        '#0a373b',
      ],
      [
        [
          [289, 221],
          [332, 205],
          [366, 204],
        ],
        70,
        '#082f34',
      ],
    ]) {
      const line = edge(points, 0.045),
        end = points.at(-1)
      polygon(colour, [
        ...line,
        [end[0], end[0] > 355 ? 230 : end[1] + 1],
        [points[0][0], end[0] === 360 ? 220 : Math.max(end[1], points[0][1]) + 2],
      ])
      pines(line, z, colour, 0.55)
    }
  }
  if (scene === 'business') {
    sky('#f8d9bc', '#ffeab8', '#fa984a', 233, 99, 27, '#81462c', [
      [172, 65, 0.7, -0.15],
      [183, 75, 0.5, 0.27],
      [196, 60, 0.97, -0.25],
    ])
    ridge('#edaf79', [
      [0, 154],
      [38, 145],
      [73, 152],
      [111, 141],
      [146, 146],
      [200, 132],
      [222, 119],
      [230, 121],
      [234, 110],
      [248, 110],
      [254, 122],
      [271, 133],
      [306, 141],
      [335, 97],
      [362, 99],
    ])
    ridge('#e3905b', [
      [0, 172],
      [69, 153],
      [94, 161],
      [121, 156],
      [168, 159],
      [217, 139],
      [234, 138],
      [250, 143],
      [302, 130],
      [360, 140],
    ])
    function rock(x, y, s, b, light, dark) {
      const line = (points) =>
        edge(
          points.map(([a, v]) => [x + a * s, y + v * s]),
          0.055,
        )
      const top = line([
        [-63, 87],
        [-20, 54],
        [-16, 44],
        [-12, 42],
        [-10, 8],
        [-6, 7],
        [-5, 0],
        [b, 0],
        [b + 2, 8],
        [b + 5, 10],
        [b + 5, 26],
        [b + 8, 29],
        [b + 9, 47],
        [b + 21, 65],
        [b + 47, 85],
      ])
      polygon(light, top)
      polygon(dark, [
        ...top.filter(([a]) => a >= x + b * 0.28 * s),
        ...line([
          [b * 0.12, 74],
          [b * 0.25, 54],
          [b * 0.15, 43],
          [b * 0.28, 27],
          [b * 0.32, 3],
        ]),
      ])
      for (const [a, v] of top) {
        if (rnd() < 0.76) continue
        const size = between(0, 38) * s
        polygon('#87352648', [
          [a, v],
          [a + between(-4, 2), v + size],
          [a + between(1, 3), v + size * 0.5],
        ])
      }
    }
    rock(194, 124, 0.49, 15, '#db7646', '#bc5d43')
    rock(308, 77, 1.08, 15, '#db6e36', '#a54431')
    rock(270, 97, 0.83, 5, '#dd7741', '#a7432b')
    rock(363, 58, 1.37, 40, '#ad452a', '#893c24')
    ridge(
      '#c95e33',
      [
        [0, 179],
        [78, 173],
        [144, 169],
        [191, 171],
        [241, 157],
        [300, 151],
        [360, 121],
      ],
      0.055,
    )
    ridge(
      '#ffb461',
      [
        [0, 175],
        [77, 170],
        [154, 176],
        [201, 171],
        [280, 161],
        [363, 153],
      ],
      0.03,
    )
    for (let i = 0; i < 500; i++) {
      let x = between(0, 360),
        y = between(161, 220)
      if (y > 180 - x * 0.068) dot(x, y, between(2, 12), '#bb453531', 0.45)
    }
    c.beginPath()
    c.moveTo(252, 164)
    c.bezierCurveTo(74, 179, 312, 176, 80, 206)
    c.lineTo(177, 206)
    c.bezierCurveTo(282, 173, 101, 180, 252, 164)
    paint('#ffe1a0')
    ridge(
      '#a43f29',
      [
        [0, 150],
        [32, 154],
        [75, 177],
        [113, 181],
        [157, 191],
        [165, 194],
        [143, 203],
        [238, 206],
        [271, 183],
        [315, 172],
        [357, 155],
        [364, 153],
      ],
      0.06,
    )
    ridge(
      '#732d24',
      [
        [0, 174],
        [56, 181],
        [96, 201],
        [210, 219],
        [279, 197],
        [322, 184],
        [360, 180],
      ],
      0.045,
    )
    const ground = ridge(
      '#492320',
      [
        [0, 190],
        [56, 200],
        [125, 221],
        [238, 223],
        [301, 214],
        [360, 192],
      ],
      0.06,
    )
    for (const [x, y] of ground) if (rnd() < 0.33) dot(x, y, between(1, 5), '#492320')
    function cactus(x, y, size) {
      c.save()
      c.translate(x, y)
      c.scale(size, size)
      c.strokeStyle = tone('#492320')
      c.lineWidth = 4.7
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, -46)
      c.stroke()
      c.lineWidth = 3.5
      c.beginPath()
      c.moveTo(-9, -34)
      c.quadraticCurveTo(-10, -18, -6, -18)
      c.lineTo(0, -18)
      c.moveTo(10, -27)
      c.quadraticCurveTo(11, -11, 6, -11)
      c.lineTo(0, -11)
      c.stroke()
      c.restore()
    }
    cactus(25, 199, 0.79)
    cactus(46, 206, 0.48)
    cactus(298, 218, 0.55)
    cactus(329, 209, 1.13)
  }
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const y = Math.floor(i / (4 * canvas.width)) / scale
    const grain = (rnd() + rnd() + rnd() - 1.5) * (night ? 10 : 9 + 7 * Math.min(1, y / 160))
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain
  }
  c.putImageData(pixels, 0, 0)
}

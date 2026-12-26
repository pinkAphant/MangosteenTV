// Native recipes double as editable Studio examples. Dimensions in millimetres.
export const counter = {
  sundae: [
    'A three-flavour sundae in a jade pedestal bowl with a cherry',
    `cylinder foot #347983 0 5 0 100 10
cylinder stem #73cad0 0 32 0 32 46
cylinder bowl #82ded8 0 76 0 136 44
cylinder rim #23879e 0 96 0 150 10
sphere vanilla #ffe2b0 -32 119 7 68
sphere strawberry #fc8aac 32 119 7 68
sphere chocolate #834131 0 155 -12 73
sphere cherry #d90837 6 195 -8 26
cylinder wafer #e49656 -49 166 -19 17 112`,
  ],
  boba: [
    'A lavender bubble tea with a striped lid, black pearls and a peach straw',
    `cylinder tea #b080e8 0 74 0 106 148
cylinder base #7445aa 0 5 0 110 10
cylinder lid #fa95ba 0 149 0 119 14
cylinder seal #fff3dc 0 157 0 110 5
cylinder straw #ff6254 19 185 0 18 60
sphere pearl_a #30183f 0 18 51 18
sphere pearl_b #30183f -19 21 48 18
sphere pearl_c #30183f 19 17 48 18
sphere pearl_d #30183f 8 35 50 18
sphere pearl_e #30183f -11 40 50 18
sphere pearl_f #30183f -33 37 40 18
sphere pearl_g #30183f 35 25 38 18
sphere pearl_h #30183f 29 52 43 18
box label #fff3dc 0 97 52 50 26 10
sphere seal_red #f12c69 0 97 57 18`,
  ],
  soda: [
    'A red and white striped soda with blue straw',
    `cylinder cup #ee3045 0 72 0 98 144
cylinder stripe #fffbe6 0 53 0 100 20
cylinder stripe_top #fffbe6 0 98 0 100 20
cylinder rim #ebefff 0 147 0 110 10
cylinder lid #ffffff 0 155 0 94 8
cylinder straw #2885ce -12 184 0 13 60`,
  ],
  flan: [
    'Caramel flan on a blue plate with a cherry and two syrup drips',
    `cylinder plate #3083bd 0 6 0 182 12
cylinder porcelain #fff8ea 0 11 0 169 6
cylinder syrup #aa441d 0 16 0 153 5
cylinder custard #ffd24c 0 52 0 121 70
cylinder caramel #ae3918 0 90 0 124 10
cylinder drip_left #ae3918 -27 76 53 11 28
cylinder drip_right #ae3918 21 69 55 9 39
sphere cream #fff6c4 0 97 0 39
sphere cherry #df1233 -2 119 3 24`,
  ],
  dango: [
    'Pink, white and green dango on a skewer in a little lacquer stand',
    `cylinder tray #ac282b 0 4 0 95 8
cylinder base #472338 0 13 0 50 12
cylinder skewer #f0bb76 0 92 0 8 172
sphere matcha #89c452 0 45 0 52
sphere rice #fff7dc 0 93 0 52
sphere peach #f981a2 0 141 0 52`,
  ],
  coffee: [
    'Dark coffee in a saffron cup with a squared handle on a jade saucer',
    `cylinder saucer #439493 -4 6 0 172 12
cylinder cup #f58c1e -10 63 0 108 102
cylinder stripe #ffcf3b -10 48 0 110 22
cylinder rim #ffe5a6 -10 113 0 112 7
cylinder roast #462139 -10 116 0 99 4
box handle_upper #ffa823 57 95 0 46 13 14
box handle_lower #ffa823 57 36 0 46 13 14
box grip #ffa823 74 66 0 13 65 14`,
  ],
  pie: [
    'Lattice cherry pie in a blue enamel pan',
    `cylinder pan #3c7f9e 0 16 0 194 32
cylinder rim #95dceb 0 34 0 208 6
cylinder crust #e68e35 0 41 0 202 13
cylinder cherries #b8143c 0 47 0 182 9
box pastry_a #ffbc58 -46 51 0 17 10 164
box pastry_b #ffbc58 0 51 0 17 10 195
box pastry_c #ffbc58 46 51 0 17 10 164
box pastry_d #ffce74 0 55 -46 164 10 17
box pastry_e #ffce74 0 55 0 195 10 17
box pastry_f #ffce74 0 55 46 164 10 17
sphere cherry_a #e31f38 30 62 28 32
sphere cherry_b #f7374b 0 65 36 31`,
  ],
  waffle: [
    'Upright square waffle with a butter pat and maple syrup',
    `box batter #ce6827 0 78 0 156 156 22
${Array.from({ length: 6 }, (_, i) => 'box stripe_' + i + ' #ffb532 ' + (i * 29 - 72) + ' 78 11 9 156 12\nbox row_' + i + ' #ffbc4e 0 ' + (i * 29 + 6) + ' 11 156 9 12').join('\n')}
box butter #fff593 0 90 22 47 38 13
box syrup #a64a19 -51 130 18 8 47 8
box syrup_two #a64a19 36 116 18 11 76 8`,
  ],
  bento: [
    'A red lacquer bento with rice, pickled plum, omelette and peas',
    `box tray #3b1920 0 10 0 216 20 146
box lacquer #ab2531 0 22 0 214 6 144
box rice #fff5de -45 33 0 108 16 126
sphere plum #c61c41 -45 44 0 28
box divider #45121a 15 34 0 6 18 144
box omelette #ffb52a 63 37 -32 74 24 49
box nori #19382e 63 39 -32 18 24 51
sphere pea_a #7faa30 39 38 21 28
sphere pea_b #9dcc49 67 38 20 28
sphere pea_c #649333 85 37 45 26
sphere pea_d #a2cf45 53 37 46 26`,
  ],
  soup: [
    'A tomato soup tin with rolled rims, a tomato emblem and a pull tab',
    `cylinder bottom #a3b6c2 0 3 0 88 6
cylinder tin #bc2931 0 58 0 84 106
cylinder paper #ffead1 0 34 0 85 55
cylinder top #bacad3 0 113 0 88 6
cylinder lid #718796 0 116 0 78 2
box tab #e4edf2 0 119 9 13 4 24
sphere tomato #ec4030 0 59 41 32
box leaf #2e763e 0 75 45 22 6 8`,
  ],
  butter: [
    'A butter dish with a partly sliced stick and a pat laid flat',
    `box dish #387ab0 0 6 0 198 12 98
box glaze #c2f1fa 0 13 0 188 4 88
box stick #ffc739 -33 38 0 110 46 52
box slice #ffdd63 31 38 0 12 46 52
box pat #ffe880 65 21 0 44 12 52`,
  ],
  honey: [
    'An amber honey jar with a brass lid, cream label and honey running down the side',
    `cylinder foot #a34c09 0 5 0 96 10
cylinder jar #ed8f14 0 60 0 108 104
cylinder neck #bb540e 0 116 0 86 12
cylinder cap #ffdb65 0 129 0 96 16
box label #fff0c6 0 57 52 62 46 8
sphere seal #ca7517 0 57 56 30
box spill #ffbe0c -32 112 39 13 22 14
cylinder drip #ffbe0c -32 94 44 14 36
sphere bead #ffbe0c -32 76 44 17`,
  ],
}

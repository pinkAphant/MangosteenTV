// Authored Workshop equivalents in millimeters. Each primitive supplies its render and collider dimensions.
export const designs = [
  [
    'A walnut dining stool with square feet and a red seat cushion',
    `box seat #8c5636 0 430 0 400 40 400
box cushion #ae3434 0 470 0 380 40 380
box leg_fl #522f22 -160 205 160 40 410 40
box leg_fr #522f22 160 205 160 40 410 40
box leg_bl #522f22 -160 205 -160 40 410 40
box leg_br #522f22 160 205 -160 40 410 40`,
  ],
  [
    'A brass floor lamp with a green cylindrical shade',
    `cylinder foot #574535 0 20 0 360 40
cylinder stem #d8b254 0 620 0 26 1160
cylinder shade #257963 0 1320 0 440 240
sphere finial #d8b254 0 1460 0 40`,
  ],
  [
    'A red gumball dispenser with a black coin slot and a glass globe',
    `cylinder foot #5e2121 0 15 0 230 30
cylinder housing #d7322a 0 115 0 190 170
box coin_slot #141419 0 125 95 44 8 8
sphere globe #9bdded 0 310 0 220
cylinder lid #d7322a 0 420 0 100 20`,
  ],
  [
    'An art deco theater marquee with three pearl bulbs and a violet sign',
    `box column_left #b18639 -360 600 0 80 1200 120
box column_right #b18639 360 600 0 80 1200 120
box marquee #553b93 0 1340 0 940 280 140
sphere lamp_left #fff0c0 -300 1340 70 90
sphere lamp_middle #fff0c0 0 1340 70 90
sphere lamp_right #fff0c0 300 1340 70 90`,
  ],
  [
    'A mint refrigerator with separate white handles and two doors',
    `box cabinet #589e8c 0 850 0 720 1700 620
box freezer #8adbc4 0 1440 330 710 500 40
box fridge #8adbc4 0 590 330 710 1170 40
box upper_pull #fff5e8 -270 1270 368 34 140 36
box lower_pull #fff5e8 -270 980 368 34 290 36`,
  ],
  [
    'A black and cream upright piano with a keyboard and two brass pedals',
    `box case #231f26 0 560 -90 1400 1120 340
box manual #fffbec 0 700 185 1360 60 210
box rail #19171e 0 645 185 1400 50 210
box pedal_left #d0a550 -70 48 140 50 28 120
box pedal_right #d0a550 70 48 140 50 28 120`,
  ],
  [
    'A tiered cylindrical wedding cake with gold edging and two berry toppers',
    `cylinder base #fff3d6 0 50 0 340 100
cylinder ribbon #cc942e 0 14 0 344 24
cylinder tier #fff3d6 0 150 0 220 100
cylinder ribbon_top #cc942e 0 112 0 224 24
sphere berry_left #9c1538 -20 220 0 40
sphere berry_right #9c1538 20 220 0 40`,
  ],
  [
    'A blue luggage trunk with brown straps and a brass clasp',
    `box trunk #214374 0 160 0 660 320 340
box lid #345d92 0 370 0 660 100 340
box strap_left #743f22 -210 210 0 40 420 352
box strap_right #743f22 210 210 0 40 420 352
box clasp #d5a638 0 320 178 90 80 16`,
  ],
  [
    'A cylindrical espresso cup on a saucer with dark coffee and square handle',
    `cylinder saucer #ede2d1 0 4 0 140 8
cylinder cup #fff9ee 0 44 0 80 72
cylinder coffee #46271d 0 81 0 72 2
box handle_top #fff9ee 50 68 0 28 8 10
box handle_bottom #fff9ee 50 28 0 28 8 10
box handle_side #fff9ee 64 48 0 8 48 10`,
  ],
  [
    'A burgundy post box with a letter slot, white nameplate and black footing',
    `cylinder base #212121 0 65 0 520 130
cylinder post #9d2337 0 665 0 460 1070
cylinder roof #b01d33 0 1240 0 530 80
box slot #17131c 0 1010 230 260 50 30
box plate #fff3d4 0 800 230 180 190 30`,
  ],
  [
    'A wood turntable with a charcoal record, red center label and silver spindle',
    `box plinth #966442 0 35 0 460 70 360
cylinder platter #b3bbc4 -40 79 0 324 18
cylinder record #24212a -40 90 0 300 4
cylinder label #b13227 -40 93 0 98 2
cylinder spindle #bebebe -40 100 0 8 12
box arm #999999 144 90 0 20 40 230`,
  ],
  [
    'A long green billiards table with walnut rails and four timber legs',
    `box felt #0c714e 0 740 0 2000 80 1000
box north #603826 0 800 -480 2000 40 40
box south #603826 0 800 480 2000 40 40
box east #603826 980 800 0 40 40 920
box west #603826 -980 800 0 40 40 920
box leg_fl #603826 -880 350 380 100 700 100
box leg_fr #603826 880 350 380 100 700 100
box leg_bl #603826 -880 350 -380 100 700 100
box leg_br #603826 880 350 -380 100 700 100`,
  ],
  [
    'A three scoop ice cream sundae with a silver pedestal and cherry',
    `cylinder foot #b2b8c0 0 6 0 110 12
cylinder stem #b2b8c0 0 42 0 18 60
cylinder bowl #6da7bb 0 97 0 168 50
sphere mint #8ce7c1 -38 146 0 80
sphere chocolate #723827 38 146 0 80
sphere vanilla #fff2cf 0 206 0 80
sphere cherry #ca2435 0 252 0 20`,
  ],
  [
    'A stacked cheeseburger with tomato, lettuce and a square slice of cheese',
    `cylinder bottom_bun #c97835 0 12 0 138 24
cylinder patty #5f3927 0 36 0 146 24
box cheese #ffc438 0 50 0 118 4 118
cylinder tomato #ce3325 0 58 0 130 12
cylinder lettuce #6bab38 0 68 0 154 8
cylinder top_bun #eba64e 0 89 0 142 34`,
  ],
  [
    'A cobalt drafting cabinet with three drawers and three copper pulls',
    `box case #163560 0 390 0 680 780 500
box lower #245799 0 140 270 640 220 40
box middle #245799 0 390 270 640 220 40
box upper #245799 0 640 270 640 220 40
box pull_lower #ce754c 0 140 305 180 30 30
box pull_middle #ce754c 0 390 305 180 30 30
box pull_upper #ce754c 0 640 305 180 30 30`,
  ],
  [
    'A railway signal post with three colored lenses in a dark housing',
    `box base #797576 0 100 0 560 200 540
cylinder pole #444c51 0 1100 0 120 1800
box housing #191919 0 2440 0 340 880 200
sphere red #e3393f 0 2700 100 200
sphere amber #ffb931 0 2440 100 200
sphere green #189962 0 2180 100 200`,
  ],
]

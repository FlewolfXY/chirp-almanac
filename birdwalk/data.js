// Coordinates are measured on the painted panoramas, in 1050 x 447 design units.
// Foot position, body scale, initial direction. The first perch is the landmark.
export const W=1050, H=447
export const places=[
  {id:'lake',name:'浅苇湾',time:'夏日 · 晴',cue:'柳梢下的枯枝，有一小截会突然变蓝。',center:532,pocket:620,pin:[47,42],water:201,
    slots:[
      ['egret',562,323,.57,1],['king',696,242,.48,-1],
      ['mallard',304,262,.43,1],['moor',830,318,.42,-1],
      ['pond',162,311,.52,1],['moor mallard',412,218,.25,-1]
    ]},
  {id:'stream',name:'石桥溪',time:'早春 · 花雨',cue:'沿水面找石头。那根一上一下的长尾巴很显眼。',center:490,pocket:568,pin:[21,21],water:269,
    slots:[
      ['wagtail',550,340,.53,1],['cap',326,288,.44,1],['plum',697,264,.39,-1],
      ['king thrush',150,317,.52,1],['thrush king',917,305,.56,-1]
    ]},
  {id:'grove',name:'乌桕林',time:'初秋 · 微风',cue:'林子里有两粒白色的小眼圈。红果一晃，就看得见了。',center:506,pocket:500,pin:[76,21],
    slots:[
      ['whiteeye',542,261,.45,1],['longtail',383,157,.47,1],['bulbul',777,282,.58,-1],
      ['redstart',248,358,.53,1],['longtail whiteeye',183,159,.38,1],['bulbul redstart',917,245,.45,-1]
    ]},
  {id:'tide',name:'灯塔滩',time:'落日 · 退潮',cue:'退潮后，长腿的、弯嘴的，都在沙洲上吃晚饭。',center:514,pocket:503,pin:[81,75],water:182,
    slots:[
      ['stilt',468,321,.59,1],['avocet',594,267,.48,-1],['oyster',300,344,.56,1],
      ['gull',786,246,.42,-1],['egret pond',147,241,.35,1],['gull oyster',893,341,.52,-1]
    ]},
  {id:'night',name:'月桂径',time:'月夜 · 星明',cue:'等一对金黄的眼睛睁开。屋檐边的树影里，还有一对。',center:513,pocket:575,pin:[20,77],water:248,
    slots:[
      ['scops',610,299,.61,-1],['owlet',355,200,.52,1],
      ['night',825,275,.71,-1],['longtail',256,346,.48,1],['owlet scops',199,192,.42,1]
    ]}
]
// Palette order: crown, mantle, belly, flight feathers, shoulder, beak, legs, iris.
export const birds={}
function add(id,name,latin,kind,color,note,voice,acts,extra={}){
  const [head,back,chest,dark,wing,bill,leg,iris]=color.split(' ').map(v=>'#'+v)
  birds[id]={id,name,latin,kind,head,back,chest,dark,wing,bill,leg,iris,note,voice,acts:acts.split(' '),...extra}
}
add('egret','白鹭','Egretta garzetta','heron','fffdf4 e4e3dc fffffa b2c3ca f3f4ed 272c2c 313d41 f7c542',
  '黑嘴像一支细笔，后脑勺拖两根白丝。绕湖飞了一圈，落回原来的位置，仿佛刚才只是想了一下。','croak','缩着脖子 探水 绕湖一圈',{height:149,span:155})
add('king','普通翠鸟','Alcedo atthis','song','136783 008bb2 e78435 163e59 117698 1b2631 df5837 33201d',
  '枝上一粒蓝，肚子却是暖橘色。它先把脑袋一点一点地往下探，等你眨眼，水面已经开了一朵花。','pip','盯着水面 点头丈量 扎进水里',{height:73,span:130,tail:21,billL:39})
add('mallard','绿头鸭','Anas platyrhynchos','duck','115747 8c8279 e2ded1 303a49 aea69b efbf39 df702d 653e22',
  '绿头、细白颈环，尾部还有一枚向上卷的小钩。这位先生把头埋进水里时，那枚小钩就翘得更高。','quack','慢慢划水 梳理翅膀 倒栽葱',{height:68,span:146})
add('moor','黑水鸡','Gallinula chloropus','duck','292d38 4a443f 424850 222734 554940 ce3a28 969c40 d54726',
  '红色额甲接着一小截黄嘴尖。它每往前游一点，脑袋也往前送一下，白色的尾下羽不时闪出来。','tik','点头划水 翘起小尾巴 低头啄水',{height:63,span:133})
add('pond','池鹭','Ardeola bacchus','heron','b39265 56483d f5e7cc d5cbb4 f3ead2 e4ad40 b1aa53 f1d553',
  '一身芦苇色，蹲下来就融进岸边。起飞时两片白翅膀忽然展开，像谁抖开了一块手帕。','croak','岸边伏着 伸长脖子 展开白翅',{height:111,span:140})
add('wagtail','白鹡鸰','Motacilla alba','song','323741 849199 f8f7ed 242d36 596673 232832 383638 302221',
  '黑白相间，像穿了一件干净的小礼服。停下脚步以后，尾巴还在给溪水打拍子。','zit','上下摆尾 轻跳 啄石缝',{tail:76,height:74,span:164})
add('cap','白顶溪鸲','Phoenicurus leucocephalus','song','242c37 303945 c35328 222938 37434f 29282a 3b3433 462f1b',
  '头顶一小片白，胸以下像火苗。它在急水边欠一欠身，像是给石头鞠躬。','trill','溪边张望 鞠个躬 短飞',{height:78,span:133,tail:46})
add('plum','红尾水鸲','Phoenicurus fuliginosus','song','466685 536f8c 728aa1 314860 436282 242631 463d36 3c2722',
  '这只雄鸟全身石板蓝。盯着它等几秒，锈红的尾羽会在石头上方打开，像一把折扇。','pip','石上停歇 展尾 摇头寻食',{height:76,span:135,tail:46})
add('thrush','紫啸鸫','Myophonus caeruleus','song','202645 263b67 242c4d 171c35 293862 d9a337 322c2d 41261a',
  '远看近乎黑色。等它转身，肩膀和胸前会亮起一片蓝紫色的小光点，像被溪水溅湿了。','flute','听水 抖羽 在石间鸣唱',{height:77,span:142,tail:50})
add('whiteeye','暗绿绣眼鸟','Zosterops simplex','song','979f32 7b8b30 f2ebce 4f582c 8a963e 2b322b 72615a 5e341d',
  '细白的眼圈像是拿线一针一针绣的。下巴那一小块亮黄，在叶子背后也藏不住。','chirp','寻找果子 歪头 轻声啾鸣',{height:74,span:126,tail:32})
add('longtail','银喉长尾山雀','Aegithalos caudatus','song','fff9ee 55444a f8ebe1 2a2832 b48c7d 322b2a 443936 342217',
  '蓬松的小饭团，后面缀着一根长长的尾羽。困的时候，整个脑袋慢慢陷进肩膀里。','tiny','蓬成一团 眯起眼睛 挪挪脚',{height:74,span:155,tail:79,billL:8})
add('bulbul','红耳鹎','Pycnonotus jocosus','song','24232b 67554b fbf1de 392f30 735f53 29252a 54423e 40201e',
  '尖尖的黑冠、雪白的脸颊，眼后是小小一抹红。不知道它是先开口，还是先把冠羽竖起来。','warble','挺胸站立 竖起冠羽 放声唱歌',{height:94,span:138,tail:50})
add('redstart','北红尾鸲','Phoenicurus auroreus','song','c0beb9 484444 eb8636 2b2c34 393941 25252a 433b37 331f15',
  '银灰的头顶，翅膀上一道白斑，尾羽像一撮日落。它站在那儿，尾巴突然抖了三下。','zit','枝头守望 颤尾 挪动脚爪',{height:77,span:133,tail:45})
add('stilt','黑翅长脚鹬','Himantopus himantopus','shore','faf8ee 252a37 f9fbf6 1d2731 273341 23242a d26b63 c03624',
  '粉红色的双腿比倒影还抢眼。往前迈一步，膝下那片薄薄的暮色也跟着晃一下。','peep','站在倒影里 踱方步 俯身觅食',{height:133,span:142,legs:69})
add('avocet','反嘴鹬','Recurvirostra avosetta','shore','2a2b35 f9f5e7 fffdf7 252736 f9f8ed 22272c 74969f 472a26',
  '细嘴向上翘起，左右轻扫。它正把这一小片潮水，仔仔细细地梳一遍。','peep','静候潮水 涉水 横扫水面',{height:112,span:151,legs:46})
add('oyster','蛎鹬','Haematopus ostralegus','shore','262631 36333b fbf6ec 282933 3a3a40 f45726 df9286 ea3823',
  '身上只穿了黑白两色，眼睛和又长又直的嘴却红得热烈。它在沙子里找到什么了？','whit','沙滩小憩 迈步 探进沙里',{height:91,span:146,legs:31})
add('gull','红嘴鸥','Chroicocephalus ridibundus','shore','fffcf2 b7c3cf fffdf7 484c60 c9d3da cd4934 b74433 482c21',
  '这只还穿着冬装，眼后只留下一粒黑色的逗号。风到了，它张开长翅，几乎不用扇动。','gull','迎着海风 整理羽毛 顺风滑翔',{height:90,span:138,legs:29})
add('night','夜鹭','Nycticorax nycticorax','heron','273544 293848 dbdeda 485563 9ba8ba 222634 edb457 d93627',
  '黑帽、灰翅、红眼睛。趁它还没缩起脖子，找找脑后那几根细长的白羽。','croak','枝头值夜 伸颈察看 收起脖子',{height:107,span:146})
add('scops','领角鸮','Otus lettia','owl','916f51 654836 cda57b 3c2c27 775944 4b3b2e c59257 d69432',
  '头顶两个小尖角是羽毛。它歪头听了一会儿，忽然两眼都睁圆了。树下刚才有声音吗？','hoot','听远处的风 歪头 立起耳羽',{height:116,span:76})
add('owlet','斑头鸺鹠','Glaucidium cuculoides','owl','814e30 70452b f4d8ab 472b20 91562e c89953 d4a051 f8bd32',
  '没有尖耳朵，脑袋圆圆的，胸口有细密的褐色斑纹。它正用两盏小金灯，仔细观察你。','tu','守着树枝 左右打量 闭眼打盹',{height:99,span:70})
export const count=Object.keys(birds).length
export const homes=id=>places.filter(p=>p.slots.some(slot=>slot[0].split(' ').includes(id)))
export const localIDs=p=>[...new Set(p.slots.flatMap(slot=>slot[0].split(' ')))]


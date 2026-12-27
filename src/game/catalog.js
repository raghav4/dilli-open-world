// The first nine names come from the bundled OSM extract. Coordinates are door
// centres snapped to the ground-floor walls, between pairs of arcade columns.
// Menus, merchandise, prices, book text and the other shops are game fiction.
const bite = (name, price, hp) => ({ name, price, hp });
const sip = (name, price, hp) => ({ name, price, hp, drink: true });
const shirt = (name, price, color) => ({ name, price, color });
const book = (name, price, text) => ({ name, price, text });

function shop(id, name, x, z, kind, sign, color, ...items) {
  return { id, name, x, z, kind, sign, color, items: items.map(item => ({ ...item, id: id + '/' + item.name })) };
}
export const SHOPS = [
  shop('wengers', "Wenger’s", -156.46, -62.92, 'bakery', 'BAKERY  •  CONFECTIONERY', '#7e1c2b',
    bite('Paneer patty', 55, 15), bite('Chocolate éclair', 80, 22), bite('Pineapple pastry', 95, 28)),
  shop('keventers', 'Keventer’s', -161.10, -79.23, 'shakes', 'MILK  •  SHAKES', '#156365',
    sip('Cold coffee', 65, 16), sip('Butterscotch shake', 85, 22), sip('Chocolate malt', 95, 28)),
  shop('coffee', 'United Coffee House', 161.58, 42.36, 'cafe', 'COFFEE  •  DINING', '#214436',
    sip('Filter coffee', 60, 15), bite('Chilli cheese toast', 100, 28), bite('Paneer club sandwich', 150, 45)),
  shop('fabindia', 'Fabindia', -195.74, 70.99, 'cloth', 'COTTON  •  LINEN', '#962f22',
    shirt('Indigo shirt', 150, '#21437e'), shirt('Saffron shirt', 175, '#e49a26'), shirt('Ivory shirt', 190, '#fbebc8')),
  shop('embassy', 'The Embassy', 131.08, -101.85, 'cafe', 'TEA  •  DINING', '#43253f',
    bite('Jumbo samosa', 55, 16), sip('Masala tea', 35, 9), bite('Dal makhani & naan', 165, 50)),
  shop('haldirams', 'Haldiram’s', 247.96, -148.18, 'sweets', 'CHAAT  •  MITHAI', '#a3221b',
    bite('Raj kachori', 90, 25), bite('Chole bhature', 135, 40), bite('Gulab jamun', 60, 15)),
  shop('oxford', 'Oxford Bookstore', 212.25, 202.00, 'books', 'FICTION  •  POETRY', '#a12b24',
    book('Last Metro', 90, 'The doors closed on his scarf. At every station a little more of it came loose. By Rajiv Chowk he was wearing a collar, and a woman on the platform was rolling up a ball of red wool.'),
    book('The Outer Circle', 120, 'My father taught me to drive here. Three times round, he said. On the fourth lap I realised he had fallen asleep. I went round again, a little slower.'),
    book('Monsoon Letters', 150, 'We sheltered under the same arch all July. When the rain stopped, I went there with two cups of tea and a very unconvincing umbrella.')),
  shop('jain', 'Jain Book Depot', 36.40, -205.37, 'books', 'BOOKS  •  STATIONERY', '#263e60',
    book('A Driver’s Diary', 65, 'Fare number eleven wanted to see all of Delhi in an afternoon. We made it as far as the next signal. A wedding, a protest and a cricket match went past us. He tipped well.'),
    book('The Missing Column', 100, 'I counted the pillars from the bakery to the tailor. Sixty on my way there, fifty-nine on my way back. The last one had stepped out for tea.'),
    book('Two Rupees', 125, 'The bookseller gave me a bus ticket as a bookmark. On the back was my mother’s handwriting. A list of things to buy, ending with my first school atlas.')),
  shop('hira', 'Hira Sweets', 35.23, -287.66, 'sweets', 'SWEETS  •  SNACKS', '#a3471e',
    bite('Balushahi', 40, 10), bite('Kaju katli', 70, 18), sip('Sweet lassi', 65, 18)),

  // One more open storefront in each of the other CP arcade buildings.
  shop('loom', 'Neel Looms', -87.88, -150.90, 'cloth', 'HANDLOOM  •  COTTON', '#20415e',
    shirt('Teal shirt', 130, '#147870'), shirt('Sky blue shirt', 145, '#83bce9'), shirt('Plum shirt', 165, '#63325e')),
  shop('toast', 'Parkside Toast', 9.46, 177.83, 'cafe', 'COFFEE  •  TOAST', '#553526',
    sip('Cutting chai', 20, 6), bite('Bun maska', 45, 12), bite('Bombay toast', 80, 23)),
  shop('soda', 'Gully Soda', 124.33, 115.04, 'shakes', 'FRESH  •  CHILLED', '#126879',
    sip('Jaljeera', 25, 7), sip('Masala shikanji', 40, 11), sip('Aam panna', 50, 14)),
  shop('button', 'Button & Thread', 51.36, 159.28, 'cloth', 'TAILORS  •  SHIRTS', '#373e47',
    shirt('Olive shirt', 110, '#717a35'), shirt('Jet black shirt', 175, '#171a20'), shirt('Coral shirt', 180, '#f46751')),
  shop('oven', 'The Little Oven', 37.90, 162.46, 'bakery', 'BREAD  •  CAKES', '#754321',
    bite('Jeera biscuits', 30, 8), bite('Cinnamon roll', 70, 18), bite('Walnut brownie', 90, 25)),
  shop('chai', 'Chai No. 9', 80.08, 152.98, 'cafe', 'KULHAD  •  CHAI', '#6c321f',
    sip('Adrak chai', 20, 6), bite('Bread pakora', 40, 10), bite('Aloo paratha', 80, 23)),
  shop('kulfi', 'Kulfi Corner', 169.05, 133.55, 'sweets', 'KULFI  •  FALOODA', '#813446',
    bite('Malai kulfi', 40, 10), bite('Pista kulfi', 55, 15), bite('Rose falooda', 95, 26)),
  shop('leaf', 'Turning Leaf', -10.86, -265.83, 'books', 'SHORT  •  READS', '#2c4c3b',
    book('Central Park', 55, 'One kite on the grass, two boys pulling a string. High above them, a very confused pigeon.'),
    book('Platform Six', 85, 'Her train was late. He had time for a shave, a new shirt and a dozen roses. She spotted him at once, by his old shoes.'),
    book('White Arches', 95, 'They painted the arcade every winter. The man on the ladder always left a tiny blue square, just enough sky for the shopkeeper downstairs.')),
  shop('cream', 'Milk & Ice', 250.61, 138.70, 'shakes', 'ICE CREAM  •  SHAKES', '#2b5965',
    sip('Mango shake', 70, 18), sip('Rose milk', 55, 15), sip('Cookie shake', 90, 25)),
  shop('thread', 'West End Cloth', -291.32, 37.86, 'cloth', 'READY TO WEAR', '#3f374a',
    shirt('Mint shirt', 140, '#80ceaa'), shirt('Rust shirt', 125, '#b05124'), shirt('Pink shirt', 160, '#e895ae')),
  shop('crumb', 'Butter Crumb', 119.28, 272.34, 'bakery', 'PASTRIES  •  PUFFS', '#933c37',
    bite('Paneer puff', 60, 16), bite('Fruit tart', 90, 25), bite('Truffle cake', 120, 35)),
];

export const ITEMS = new Map(SHOPS.flatMap(s => s.items.map(i => [i.id, i])));
export const category = s => s.kind === 'arms' ? 'Cash only' : s.kind === 'books' ? 'Books' : s.kind === 'cloth' ? 'Clothing' : s.kind === 'shakes' ? 'Drinks' : 'Food';

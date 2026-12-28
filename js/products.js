export const PRODUCTS = [
  {
    id: 'tequenos-clasicos',
    category: 'savory',
    featured: true,
    badge: { key: 'popular', pt: 'Mais pedido', es: 'Más pedido', en: 'Best seller' },
    image: './assets/images/tequenos.jpg',
    price: 24.90,
    unit: { pt: '6 unidades', es: '6 unidades', en: '6 pieces' },
    name: {
      pt: 'Tequeños Clássicos de Queijo',
      es: 'Tequeños Clásicos de Queso',
      en: 'Classic Cheese Tequeños'
    },
    shortDesc: {
      pt: 'Palitos crocantes de massa artesanal recheados com queijo branco tipo llanero bem derretido.',
      es: 'Dedos crujientes de masa artesanal rellenos de queso blanco tipo llanero derretido.',
      en: 'Crispy hand-rolled dough sticks stuffed with melted Venezuelan white cheese.'
    },
    fullDesc: {
      pt: 'Nosso carro-chefe! Preparados todos os dias com massa leve e dourada no ponto certo. Acompanham potinho de salsa guasacaca artesanal para mergulhar cada mordida.',
      es: '¡Nuestro favorito! Preparados cada día con masa ligera y dorada al punto exacto. Incluyen porción de salsa guasacaca artesanal.',
      en: 'Our signature favorite! Rolled daily with delicate dough and fried golden-crisp. Served with a side cup of homemade green guasacaca sauce.'
    },
    tags: {
      pt: ['Queijo branco', 'Acompanha guasacaca', 'Feito na hora'],
      es: ['Queso blanco', 'Incluye guasacaca', 'Hecho al momento'],
      en: ['White cheese', 'Includes guasacaca', 'Freshly fried']
    },
    options: [
      { id: '6un', label: { pt: '6 un. (Individual)', es: '6 un. (Individual)', en: '6 pcs (Solo)' }, delta: 0 },
      { id: '12un', label: { pt: '12 un. (Compartilhar)', es: '12 un. (Compartir)', en: '12 pcs (Share)' }, delta: 19.00 },
      { id: '24un', label: { pt: '24 un. (Festa)', es: '24 un. (Fiesta)', en: '24 pcs (Party)' }, delta: 52.00 }
    ]
  },
  {
    id: 'tequenos-fiesta',
    category: 'savory',
    featured: false,
    badge: { key: 'fresh', pt: 'Para dividir', es: 'Para compartir', en: 'Share box' },
    image: './assets/images/tequenos-fiesta.jpg',
    price: 49.90,
    unit: { pt: '15 unidades + molho', es: '15 unidades + salsa', en: '15 pieces + dip' },
    name: {
      pt: 'Prato Festa Tequeños + Guasacaca',
      es: 'Bandeja Fiesta Tequeños + Guasacaca',
      en: 'Party Tequeños Platter + Dip'
    },
    shortDesc: {
      pt: 'Bandeja generosa ideal para encontros, jogos ou reuniões com muito queijo derretido e molho verde.',
      es: 'Bandeja generosa ideal para reuniones, partidos o encuentros con salsa guasacaca cremosa.',
      en: 'Generous sharing platter ideal for gatherings and game nights with creamy guasacaca.'
    },
    fullDesc: {
      pt: 'Combinação perfeita para celebrar sem trabalho: escolha tequeños só de queijo ou meio a meio com goiabada e queijo (guayaba). Entregue quentinho e crocante.',
      es: 'Combinación perfecta para compartir: elige solo de queso o mitad con guayaba y queso. Entregado calientico y crujiente.',
      en: 'The easiest crowd-pleaser: choose all cheese or half cheese & guava paste. Arrives piping hot and crisp.'
    },
    tags: {
      pt: ['Serve 3–4 pessoas', 'Guasacaca extra', 'Opção guayaba'],
      es: ['Para 3–4 personas', 'Guasacaca extra', 'Opción guayaba'],
      en: ['Serves 3–4', 'Extra guasacaca', 'Guava option']
    },
    options: [
      { id: 'queso', label: { pt: 'Só Queijo (15 un.)', es: 'Solo Queso (15 un.)', en: 'All Cheese (15 pcs)' }, delta: 0 },
      { id: 'mixto', label: { pt: 'Misto Queijo + Goiabada', es: 'Mixto Queso + Guayaba', en: 'Cheese + Guava Mix' }, delta: 4.00 }
    ]
  },
  {
    id: 'cachito-jamon',
    category: 'savory',
    featured: true,
    badge: { key: 'popular', pt: 'Clássico de padaria', es: 'Clásico de panadería', en: 'Bakery classic' },
    image: './assets/images/cachitos.jpg',
    price: 16.50,
    unit: { pt: '1 unidade grande', es: '1 unidad grande', en: '1 large roll' },
    name: {
      pt: 'Cachito de Presunto e Queijo',
      es: 'Cachito de Jamón y Queso',
      en: 'Ham & Cheese Cachito'
    },
    shortDesc: {
      pt: 'Pão macio e levemente adocicado em meia-lua, recheado generosamente com presunto picado e queijo.',
      es: 'Pan suave y ligeramente dulce en media luna, relleno de abundante jamón picado y queso.',
      en: 'Soft, lightly sweet glazed crescent bread generously filled with diced ham and melted cheese.'
    },
    fullDesc: {
      pt: 'O café da manhã e lanche da tarde mais amado da Venezuela. Massa fofinha pincelada na manteiga e assada até ficar dourada e brilhante.',
      es: 'El desayuno y merienda más querido de Venezuela. Masa esponjosa pintada con mantequilla y horneada hasta dorar.',
      en: 'Venezuela’s beloved morning and afternoon bake. Fluffy butter-brushed dough baked to a glossy golden finish.'
    },
    tags: {
      pt: ['Assado na hora', 'Massa macia', 'Ideal c/ suco'],
      es: ['Horneado hoy', 'Masa suave', 'Ideal con jugo'],
      en: ['Freshly baked', 'Soft dough', 'Great with juice']
    },
    options: [
      { id: 'jamon-queso', label: { pt: 'Presunto & Queijo', es: 'Jamón y Queso', en: 'Ham & Cheese' }, delta: 0 },
      { id: 'pollo', label: { pt: 'Frango Temperado', es: 'Pollo Criollo', en: 'Seasoned Chicken' }, delta: 1.50 },
      { id: 'combo-2', label: { pt: 'Dupla (2 un.)', es: 'Dúo (2 un.)', en: 'Duo (2 pcs)' }, delta: 14.00 }
    ]
  },
  {
    id: 'cachitos-combo',
    category: 'savory',
    featured: false,
    badge: null,
    image: './assets/images/cachitos-plato.jpg',
    price: 54.00,
    unit: { pt: 'Caixa c/ 4 un.', es: 'Caja con 4 un.', en: 'Box of 4 pcs' },
    name: {
      pt: 'Combo Cachitos da Casa',
      es: 'Combo Cachitos de la Casa',
      en: 'House Cachito Box'
    },
    shortDesc: {
      pt: 'Quatro cachitos dourados saindo do forno — perfeitos para o brunch de domingo ou equipe no escritório.',
      es: 'Cuatro cachitos dorados recién horneados — ideales para el brunch o la oficina.',
      en: 'Four warm bakery cachitos — great for Sunday brunch or sharing at the office.'
    },
    fullDesc: {
      pt: 'Monte sua caixa escolhendo o sabor tradicional de presunto e queijo ou mesclando com frango temperado e bacon.',
      es: 'Arma tu caja eligiendo el sabor tradicional de jamón y queso o combinando con pollo criollo y tocineta.',
      en: 'Build your box with classic ham & cheese or mix it up with savory seasoned chicken.'
    },
    tags: {
      pt: ['Caixa econômica', 'Quentinho', 'Contém glúten'],
      es: ['Caja ahorro', 'Recién horneado', 'Contiene gluten'],
      en: ['Value box', 'Served warm', 'Contains gluten']
    },
    options: [
      { id: '4-trad', label: { pt: '4× Presunto & Queijo', es: '4× Jamón y Queso', en: '4× Ham & Cheese' }, delta: 0 },
      { id: '4-mix', label: { pt: '2× Presunto + 2× Frango', es: '2× Jamón + 2× Pollo', en: '2× Ham + 2× Chicken' }, delta: 3.00 }
    ]
  },
  {
    id: 'tres-leches',
    category: 'desserts',
    featured: true,
    badge: { key: 'popular', pt: 'Doce favorito', es: 'Postre estrella', en: 'Top dessert' },
    image: './assets/images/tres-leches.jpg',
    price: 22.00,
    unit: { pt: 'Fatia generosa', es: 'Porción generosa', en: 'Generous slice' },
    name: {
      pt: 'Torta Tres Leches',
      es: 'Torta Tres Leches',
      en: 'Tres Leches Cake'
    },
    shortDesc: {
      pt: 'Pão-de-ló úmido embebido em três leites, coberto com merengue maçaricado e canela suave.',
      es: 'Bizcocho esponjoso bañado en tres leches, coronado con merengue flambeado y canela.',
      en: 'Ultra-moist sponge soaked in three milks, topped with torched meringue and gentle cinnamon.'
    },
    fullDesc: {
      pt: 'Servida bem gelada para realçar toda a cremosidade do leite condensado, creme de leite e leite evaporado, finalizada com merengue italiano dourado.',
      es: 'Servida bien fría para resaltar la cremosidad de la leche condensada, crema y leche evaporada con merengue italiano.',
      en: 'Served chilled for maximum silkiness from condensed, evaporated, and cream milks beneath toasted Italian meringue.'
    },
    tags: {
      pt: ['Gelado', 'Merengue artesanal', 'Contém lactose'],
      es: ['Bien frío', 'Merengue artesanal', 'Contiene lácteos'],
      en: ['Served chilled', 'Torched meringue', 'Contains dairy']
    },
    options: [
      { id: 'fatia', label: { pt: 'Fatia Individual', es: 'Porción Individual', en: 'Single Slice' }, delta: 0 },
      { id: 'media', label: { pt: 'Meia Torta (4–5 fatias)', es: 'Media Torta (4–5 porc.)', en: 'Half Cake (4–5 slices)' }, delta: 58.00 }
    ]
  },
  {
    id: 'quesillo',
    category: 'desserts',
    featured: true,
    badge: { key: 'fresh', pt: 'Tradicional', es: 'Tradicional', en: 'Traditional' },
    image: './assets/images/quesillo.jpg',
    price: 18.50,
    unit: { pt: 'Fatia c/ calda', es: 'Porción c/ caramelo', en: 'Slice w/ caramel' },
    name: {
      pt: 'Quesillo Venezuelano',
      es: 'Quesillo Venezolano',
      en: 'Venezuelan Quesillo'
    },
    shortDesc: {
      pt: 'O pudim venezuelano inconfundível com furinhos delicados, textura aveludada e calda de caramelo âmbar.',
      es: 'El clásico flan venezolano con huequitos delicados, textura suave y caramelo dorado.',
      en: 'Classic airy caramel flan with delicate signature bubbles and glossy amber syrup.'
    },
    fullDesc: {
      pt: 'Preparado em banho-maria lento com baunilha natural e toque sutil de caramelo tostado. Leve, nostálgico e perfeito para encerrar qualquer refeição.',
      es: 'Cocinado lentamente a baño de María con vainilla natural y caramelo tostado. Imprescindible en toda celebración.',
      en: 'Slow-baked in a water bath with real vanilla and deep toasted caramel. A must-have at every family table.'
    },
    tags: {
      pt: ['Sem glúten', 'Caramelo caseiro', 'Textura aerada'],
      es: ['Sin gluten', 'Caramelo casero', 'Textura aireada'],
      en: ['Gluten-free', 'House caramel', 'Airy texture']
    },
    options: [
      { id: 'slice', label: { pt: 'Fatia Individual', es: 'Porción Individual', en: 'Single Slice' }, delta: 0 },
      { id: 'whole', label: { pt: 'Quesillo Inteiro (8 fatias)', es: 'Quesillo Entero (8 porc.)', en: 'Whole Quesillo (8 slices)' }, delta: 86.00 }
    ]
  },
  {
    id: 'marquesa-chocolate',
    category: 'desserts',
    featured: false,
    badge: null,
    image: './assets/images/marquesa.jpg',
    price: 19.50,
    unit: { pt: 'Fatia gelada', es: 'Porción fría', en: 'Chilled slice' },
    name: {
      pt: 'Marquesa de Chocolate',
      es: 'Marquesa de Chocolate',
      en: 'Chocolate Marquesa'
    },
    shortDesc: {
      pt: 'Camadas irresistíveis de creme intenso de cacau e biscoito tipo maria com raspas de chocolate.',
      es: 'Capas irresistibles de crema intensa de cacao y galleta María con virutas de chocolate.',
      en: 'Rich layered dark chocolate pudding between María biscuits topped with cocoa curls.'
    },
    fullDesc: {
      pt: 'Inspirada nas festas de família venezuelanas, equilibra o doce cremoso com cacau marcante e crocância suave do biscoito embebido no leite.',
      es: 'Inspirada en las fiestas familiares venezolanas, combina crema sedosa de cacao con galletas bañadas en leche.',
      en: 'Inspired by Venezuelan birthday tables, balancing silky cocoa cream with lightly milk-dipped biscuits.'
    },
    tags: {
      pt: ['Cacau intenso', 'Bem gelada', 'Sobremesa clássica'],
      es: ['Cacao intenso', 'Bien fría', 'Clásico dulce'],
      en: ['Rich cocoa', 'Chilled', 'Classic sweet']
    },
    options: [
      { id: 'slice', label: { pt: 'Fatia Individual', es: 'Porción Individual', en: 'Single Slice' }, delta: 0 },
      { id: 'jar', label: { pt: 'Pote Família (400g)', es: 'Envase Familiar (400g)', en: 'Family Jar (400g)' }, delta: 34.00 }
    ]
  },
  {
    id: 'refri-lata',
    category: 'cans',
    featured: true,
    badge: { key: 'fresh', pt: 'Bem gelado', es: 'Bien frío', en: 'Ice-cold' },
    image: './assets/images/sodas-cans.jpg',
    price: 7.50,
    unit: { pt: 'Lata 350 ml', es: 'Lata 350 ml', en: '350 ml Can' },
    name: {
      pt: 'Refrigerantes de Lata',
      es: 'Refrescos de Lata',
      en: 'Chilled Soda Cans'
    },
    shortDesc: {
      pt: 'Latas bem geladas nos sabores Kolita Vermelha, Cítrico Dourado e Cola/Malta para acompanhar seu lanche.',
      es: 'Latas bien frías en sabores Kolita Roja, Cítrico Dorado y Cola/Malta.',
      en: 'Ice-cold cans in Red Kolita, Golden Citrus, and Classic Cola/Malta flavors.'
    },
    fullDesc: {
      pt: 'Perfeitos para acompanhar tequeños quentinhos ou cachitos! Escolha seu sabor preferido ou leve o pack com 3 latas geladas com desconto.',
      es: '¡El acompañante perfecto para tus tequeños o cachitos! Elige tu sabor favorito o lleva el pack de 3 latas.',
      en: 'The ideal pairing for crispy tequeños and warm cachitos. Pick a single flavor or grab a chilled 3-pack.'
    },
    tags: {
      pt: ['350 ml', 'Pronto p/ beber', 'Vários sabores'],
      es: ['350 ml', 'Listo para tomar', 'Varios sabores'],
      en: ['350 ml', 'Ready to drink', 'Multiple flavors']
    },
    options: [
      { id: 'kolita', label: { pt: 'Kolita Vermelha', es: 'Kolita Roja', en: 'Red Kolita' }, delta: 0 },
      { id: 'citrus', label: { pt: 'Cítrico / Guaraná', es: 'Cítrico / Guaraná', en: 'Golden Citrus' }, delta: 0 },
      { id: 'pack3', label: { pt: 'Pack Misto (3 latas)', es: 'Pack Mixto (3 latas)', en: 'Mix Pack (3 cans)' }, delta: 12.50 }
    ]
  },
  {
    id: 'refri-litro',
    category: 'liters',
    featured: false,
    badge: null,
    image: './assets/images/sodas-litro.svg',
    price: 14.90,
    unit: { pt: '1,5 L / 2 L', es: '1,5 L / 2 L', en: '1.5 L / 2 L' },
    name: {
      pt: 'Refrigerantes de Litro',
      es: 'Refrescos de Litro',
      en: 'Liter Soda Bottles'
    },
    shortDesc: {
      pt: 'Garrafas família de 1,5L e 2L bem geladas para dividir na mesa com tequeños e bandeja festa.',
      es: 'Botellas familiares de 1,5L y 2L bien frías para compartir en la mesa.',
      en: 'Family-size 1.5L and 2L chilled bottles made for sharing alongside party platters.'
    },
    fullDesc: {
      pt: 'Ideal para pedidos em grupo ou almoços de domingo. Entregamos sempre refrigerado e com muito gás.',
      es: 'Ideal para pedidos grupales o almuerzos familiares. Siempre entregados bien fríos.',
      en: 'Perfect for family lunches and group orders, always delivered sparkling and chilled.'
    },
    tags: {
      pt: ['Tamanho família', 'Garrafa lacrada', 'Super gelado'],
      es: ['Tamaño familiar', 'Botella sellada', 'Súper frío'],
      en: ['Family size', 'Sealed bottle', 'Extra chilled']
    },
    options: [
      { id: 'kolita-15', label: { pt: 'Kolita 1,5L', es: 'Kolita 1,5L', en: 'Kolita 1.5L' }, delta: 0 },
      { id: 'citrus-15', label: { pt: 'Limão Citrus 1,5L', es: 'Limón Citrus 1,5L', en: 'Citrus Lime 1.5L' }, delta: -1.00 },
      { id: 'cola-2l', label: { pt: 'Cola Clássica 2L', es: 'Cola Clásica 2L', en: 'Classic Cola 2L' }, delta: 2.00 }
    ]
  },
  {
    id: 'papelon-limon',
    category: 'juices',
    featured: true,
    badge: { key: 'popular', pt: '100% artesanal', es: '100% artesanal', en: 'House-brewed' },
    image: './assets/images/papelon-limon.jpg',
    price: 12.00,
    unit: { pt: '500 ml', es: '500 ml', en: '500 ml' },
    name: {
      pt: 'Papelón con Limón',
      es: 'Papelón con Limón',
      en: 'Papelón con Limón'
    },
    shortDesc: {
      pt: 'Clássico refresco venezuelano de rapadura de cana derretida, limão fresco e toque de hortelã.',
      es: 'Clásica bebida venezolana de papelón natural, limón recién exprimido y toque de menta.',
      en: 'Iconic Venezuelan sugarcane iced lemonade with freshly squeezed lime and crisp mint.'
    },
    fullDesc: {
      pt: 'Refrescante, natural e levemente caramelizado — a bebida perfeita para equilibrar salgados dourados e dias quentes.',
      es: 'Refrescante, natural y ligeramente acaramelado — la bebida ideal para acompañar cualquier pasapalo.',
      en: 'Refreshing, lightly caramelized, and bright with citrus — the ultimate pairing for savory snacks.'
    },
    tags: {
      pt: ['Sem conservantes', 'Limão fresco', 'Vegano'],
      es: ['Sin conservantes', 'Limón fresco', 'Vegano'],
      en: ['No preservatives', 'Fresh lime', 'Vegan']
    },
    options: [
      { id: '500ml', label: { pt: 'Copo/Garrafa 500 ml', es: 'Vaso/Botella 500 ml', en: 'Bottle 500 ml' }, delta: 0 },
      { id: '1l', label: { pt: 'Jarra/Garrafa 1 L', es: 'Jarra/Botella 1 L', en: 'Bottle 1 L' }, delta: 9.00 }
    ]
  },
  {
    id: 'sucos-tropicais',
    category: 'juices',
    featured: false,
    badge: { key: 'fresh', pt: 'Polpa natural', es: 'Fruta natural', en: 'Real fruit' },
    image: './assets/images/sucos-tropicais.svg',
    price: 13.50,
    unit: { pt: '450 ml', es: '450 ml', en: '450 ml' },
    name: {
      pt: 'Sucos Tropicais Naturais',
      es: 'Jugos Tropicales Naturales',
      en: 'Fresh Tropical Juices'
    },
    shortDesc: {
      pt: 'Feitos na hora com frutas selecionadas: Parchita (Maracujá), Goiaba rosa ou Manga doce.',
      es: 'Preparados al momento con fruta seleccionada: Parchita, Guayaba rosada o Mango.',
      en: 'Blended to order from real fruit: Passion Fruit (Parchita), Pink Guava, or Sweet Mango.'
    },
    fullDesc: {
      pt: 'Escolha seu sabor tropical e receba batido na hora com gelo e açúcar opcional.',
      es: 'Elige tu sabor tropical favorito, batido al instante con hielo y dulzor suave.',
      en: 'Pick your favorite tropical flavor, freshly blended over ice with optional light sweetness.'
    },
    tags: {
      pt: ['Fruta de verdade', 'Sem corantes', 'Vegano'],
      es: ['Fruta real', 'Sin colorantes', 'Vegano'],
      en: ['Real fruit', 'No artificial dye', 'Vegan']
    },
    options: [
      { id: 'parchita', label: { pt: 'Parchita (Maracujá)', es: 'Parchita (Maracuyá)', en: 'Passion Fruit' }, delta: 0 },
      { id: 'goiaba', label: { pt: 'Goiaba Rosa', es: 'Guayaba Rosada', en: 'Pink Guava' }, delta: 0 },
      { id: 'manga', label: { pt: 'Manga Tropical', es: 'Mango Tropical', en: 'Sweet Mango' }, delta: 1.00 }
    ]
  },
  {
    id: 'energizantes',
    category: 'energy',
    featured: false,
    badge: null,
    image: './assets/images/energizantes.svg',
    price: 13.90,
    unit: { pt: '250 ml / 473 ml', es: '250 ml / 473 ml', en: '250 ml / 473 ml' },
    name: {
      pt: 'Energizantes Gelados',
      es: 'Energizantes Fríos',
      en: 'Chilled Energy Drinks'
    },
    shortDesc: {
      pt: 'Recarregue a energia com latas servidas trincando de geladas nas versões Clássica, Tropical ou Zero.',
      es: 'Recarga energía con latas servidas bien frías en versiones Clásica, Tropical o Zero.',
      en: 'Stay powered up with ice-cold energy cans in Classic, Tropical Citrus, or Zero Sugar.'
    },
    fullDesc: {
      pt: 'Ótima pedida para noites de estudo, trabalho ou festas junto com nossas bandejas de tequeños.',
      es: 'Excelente opción para noches de estudio, trabajo o fiestas junto con tus tequeños.',
      en: 'Great for late study sessions, busy shifts, or party nights alongside warm tequeños.'
    },
    tags: {
      pt: ['Taurina & Cafeína', 'Zero disponível', 'Trincando'],
      es: ['Taurina y Cafeína', 'Opción Zero', 'Bien frío'],
      en: ['Caffeine & Taurine', 'Zero option', 'Ice-cold']
    },
    options: [
      { id: '250ml', label: { pt: 'Clássico 250 ml', es: 'Clásico 250 ml', en: 'Classic 250 ml' }, delta: 0 },
      { id: '473ml', label: { pt: 'Boost 473 ml', es: 'Boost 473 ml', en: 'Boost 473 ml' }, delta: 3.60 },
      { id: 'zero', label: { pt: 'Zero Açúcar 250 ml', es: 'Zero Azúcar 250 ml', en: 'Zero Sugar 250 ml' }, delta: 0 }
    ]
  }
];

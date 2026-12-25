/* CappyBoard Chemia – dane 118 pierwiastków. © 2026 CappySoft.pl, licencja MIT
   Źródła (sprawdzone w grudniu 2026):
   - masy atomowe: skrócone standardowe masy atomowe IUPAC/CIAAW, https://www.ciaaw.org/abridged-atomic-weights.htm
   - liczby masowe w nawiasach (brak trwałych izotopów), angielskie nazwy, grupy i okresy: IUPAC Periodic Table of the Elements, 4 maja 2022, https://iupac.org/what-we-do/periodic-table-of-elements/
   - konfiguracje, stopnie utlenienia i stany skupienia: porównane z PubChem (NIH), https://pubchem.ncbi.nlm.nih.gov/periodic-table/ ; wybór najważniejszych stopni utlenienia jest nasz.
   - polskie nazwy: porównane z https://pl.wikipedia.org/wiki/Lista_pierwiastków_chemicznych
   Lorens (103) ma tu konfigurację 7s2 7p1 za NIST; PubChem podaje 6d1. Od Z = 104 konfiguracje są przewidywane, a stan skupienia nieznany.
   Lantanowce i aktynowce nie mają podanej grupy: IUPAC nie rozstrzygnęła ostatecznie składu grupy 3.
   Kolumny: symbol|polska nazwa|angielska nazwa|masa|grupa|okres|klasa|konfiguracja|stopnie utlenienia|stan w 25°C i 1 atm */
(function (G) {
  'use strict';
  const RAW = `
H|wodór|hydrogen|1.0080|1|1|nonmetal|1s1|1,-1|g
He|hel|helium|4.0026|18|1|noble|1s2|0|g
Li|lit|lithium|6.94|1|2|alkali|[He] 2s1|1|s
Be|beryl|beryllium|9.0122|2|2|alkaline|[He] 2s2|2|s
B|bor|boron|10.81|13|2|metalloid|[He] 2s2 2p1|3|s
C|węgiel|carbon|12.011|14|2|nonmetal|[He] 2s2 2p2|4,2,-4|s
N|azot|nitrogen|14.007|15|2|nonmetal|[He] 2s2 2p3|5,4,3,2,1,-3|g
O|tlen|oxygen|15.999|16|2|nonmetal|[He] 2s2 2p4|-1,-2|g
F|fluor|fluorine|18.998|17|2|halogen|[He] 2s2 2p5|-1|g
Ne|neon|neon|20.180|18|2|noble|[He] 2s2 2p6|0|g
Na|sód|sodium|22.990|1|3|alkali|[Ne] 3s1|1|s
Mg|magnez|magnesium|24.305|2|3|alkaline|[Ne] 3s2|2|s
Al|glin|aluminium|26.982|13|3|post|[Ne] 3s2 3p1|3|s
Si|krzem|silicon|28.085|14|3|metalloid|[Ne] 3s2 3p2|4,-4|s
P|fosfor|phosphorus|30.974|15|3|nonmetal|[Ne] 3s2 3p3|5,3,-3|s
S|siarka|sulfur|32.06|16|3|nonmetal|[Ne] 3s2 3p4|6,4,2,-2|s
Cl|chlor|chlorine|35.45|17|3|halogen|[Ne] 3s2 3p5|7,5,3,1,-1|g
Ar|argon|argon|39.95|18|3|noble|[Ne] 3s2 3p6|0|g
K|potas|potassium|39.098|1|4|alkali|[Ar] 4s1|1|s
Ca|wapń|calcium|40.078|2|4|alkaline|[Ar] 4s2|2|s
Sc|skand|scandium|44.956|3|4|transition|[Ar] 3d1 4s2|3|s
Ti|tytan|titanium|47.867|4|4|transition|[Ar] 3d2 4s2|4,3,2|s
V|wanad|vanadium|50.942|5|4|transition|[Ar] 3d3 4s2|5,4,3,2|s
Cr|chrom|chromium|51.996|6|4|transition|[Ar] 3d5 4s1|6,3,2|s
Mn|mangan|manganese|54.938|7|4|transition|[Ar] 3d5 4s2|7,6,4,3,2|s
Fe|żelazo|iron|55.845|8|4|transition|[Ar] 3d6 4s2|3,2|s
Co|kobalt|cobalt|58.933|9|4|transition|[Ar] 3d7 4s2|3,2|s
Ni|nikiel|nickel|58.693|10|4|transition|[Ar] 3d8 4s2|3,2|s
Cu|miedź|copper|63.546|11|4|transition|[Ar] 3d10 4s1|2,1|s
Zn|cynk|zinc|65.38|12|4|transition|[Ar] 3d10 4s2|2|s
Ga|gal|gallium|69.723|13|4|post|[Ar] 3d10 4s2 4p1|3|s
Ge|german|germanium|72.630|14|4|metalloid|[Ar] 3d10 4s2 4p2|4,2|s
As|arsen|arsenic|74.922|15|4|metalloid|[Ar] 3d10 4s2 4p3|5,3,-3|s
Se|selen|selenium|78.971|16|4|nonmetal|[Ar] 3d10 4s2 4p4|6,4,-2|s
Br|brom|bromine|79.904|17|4|halogen|[Ar] 3d10 4s2 4p5|7,5,1,-1|l
Kr|krypton|krypton|83.798|18|4|noble|[Ar] 3d10 4s2 4p6|2,0|g
Rb|rubid|rubidium|85.468|1|5|alkali|[Kr] 5s1|1|s
Sr|stront|strontium|87.62|2|5|alkaline|[Kr] 5s2|2|s
Y|itr|yttrium|88.906|3|5|transition|[Kr] 4d1 5s2|3|s
Zr|cyrkon|zirconium|91.222|4|5|transition|[Kr] 4d2 5s2|4|s
Nb|niob|niobium|92.906|5|5|transition|[Kr] 4d4 5s1|5,3|s
Mo|molibden|molybdenum|95.95|6|5|transition|[Kr] 4d5 5s1|6,4|s
Tc|technet|technetium|[97]|7|5|transition|[Kr] 4d5 5s2|7,4|s
Ru|ruten|ruthenium|101.07|8|5|transition|[Kr] 4d7 5s1|8,4,3|s
Rh|rod|rhodium|102.91|9|5|transition|[Kr] 4d8 5s1|3|s
Pd|pallad|palladium|106.42|10|5|transition|[Kr] 4d10|4,2|s
Ag|srebro|silver|107.87|11|5|transition|[Kr] 4d10 5s1|1|s
Cd|kadm|cadmium|112.41|12|5|transition|[Kr] 4d10 5s2|2|s
In|ind|indium|114.82|13|5|post|[Kr] 4d10 5s2 5p1|3,1|s
Sn|cyna|tin|118.71|14|5|post|[Kr] 4d10 5s2 5p2|4,2|s
Sb|antymon|antimony|121.76|15|5|metalloid|[Kr] 4d10 5s2 5p3|5,3,-3|s
Te|tellur|tellurium|127.60|16|5|metalloid|[Kr] 4d10 5s2 5p4|6,4,-2|s
I|jod|iodine|126.90|17|5|halogen|[Kr] 4d10 5s2 5p5|7,5,1,-1|s
Xe|ksenon|xenon|131.29|18|5|noble|[Kr] 4d10 5s2 5p6|8,6,4,2,0|g
Cs|cez|caesium|132.91|1|6|alkali|[Xe] 6s1|1|s
Ba|bar|barium|137.33|2|6|alkaline|[Xe] 6s2|2|s
La|lantan|lanthanum|138.91||6|lanthanoid|[Xe] 5d1 6s2|3|s
Ce|cer|cerium|140.12||6|lanthanoid|[Xe] 4f1 5d1 6s2|4,3|s
Pr|prazeodym|praseodymium|140.91||6|lanthanoid|[Xe] 4f3 6s2|4,3|s
Nd|neodym|neodymium|144.24||6|lanthanoid|[Xe] 4f4 6s2|3|s
Pm|promet|promethium|[145]||6|lanthanoid|[Xe] 4f5 6s2|3|s
Sm|samar|samarium|150.36||6|lanthanoid|[Xe] 4f6 6s2|3,2|s
Eu|europ|europium|151.96||6|lanthanoid|[Xe] 4f7 6s2|3,2|s
Gd|gadolin|gadolinium|157.25||6|lanthanoid|[Xe] 4f7 5d1 6s2|3|s
Tb|terb|terbium|158.93||6|lanthanoid|[Xe] 4f9 6s2|4,3|s
Dy|dysproz|dysprosium|162.50||6|lanthanoid|[Xe] 4f10 6s2|3|s
Ho|holm|holmium|164.93||6|lanthanoid|[Xe] 4f11 6s2|3|s
Er|erb|erbium|167.26||6|lanthanoid|[Xe] 4f12 6s2|3|s
Tm|tul|thulium|168.93||6|lanthanoid|[Xe] 4f13 6s2|3,2|s
Yb|iterb|ytterbium|173.05||6|lanthanoid|[Xe] 4f14 6s2|3,2|s
Lu|lutet|lutetium|174.97||6|lanthanoid|[Xe] 4f14 5d1 6s2|3|s
Hf|hafn|hafnium|178.49|4|6|transition|[Xe] 4f14 5d2 6s2|4|s
Ta|tantal|tantalum|180.95|5|6|transition|[Xe] 4f14 5d3 6s2|5|s
W|wolfram|tungsten|183.84|6|6|transition|[Xe] 4f14 5d4 6s2|6,4|s
Re|ren|rhenium|186.21|7|6|transition|[Xe] 4f14 5d5 6s2|7,6,4|s
Os|osm|osmium|190.23|8|6|transition|[Xe] 4f14 5d6 6s2|8,4,3|s
Ir|iryd|iridium|192.22|9|6|transition|[Xe] 4f14 5d7 6s2|4,3|s
Pt|platyna|platinum|195.08|10|6|transition|[Xe] 4f14 5d9 6s1|4,2|s
Au|złoto|gold|196.97|11|6|transition|[Xe] 4f14 5d10 6s1|3,1|s
Hg|rtęć|mercury|200.59|12|6|transition|[Xe] 4f14 5d10 6s2|2,1|l
Tl|tal|thallium|204.38|13|6|post|[Xe] 4f14 5d10 6s2 6p1|3,1|s
Pb|ołów|lead|207.2|14|6|post|[Xe] 4f14 5d10 6s2 6p2|4,2|s
Bi|bizmut|bismuth|208.98|15|6|post|[Xe] 4f14 5d10 6s2 6p3|5,3|s
Po|polon|polonium|[209]|16|6|post|[Xe] 4f14 5d10 6s2 6p4|4,2,-2|s
At|astat|astatine|[210]|17|6|halogen|[Xe] 4f14 5d10 6s2 6p5|1,-1|s
Rn|radon|radon|[222]|18|6|noble|[Xe] 4f14 5d10 6s2 6p6|2,0|g
Fr|frans|francium|[223]|1|7|alkali|[Rn] 7s1|1|s
Ra|rad|radium|[226]|2|7|alkaline|[Rn] 7s2|2|s
Ac|aktyn|actinium|[227]||7|actinoid|[Rn] 6d1 7s2|3|s
Th|tor|thorium|232.04||7|actinoid|[Rn] 6d2 7s2|4|s
Pa|protaktyn|protactinium|231.04||7|actinoid|[Rn] 5f2 6d1 7s2|5,4|s
U|uran|uranium|238.03||7|actinoid|[Rn] 5f3 6d1 7s2|6,5,4,3|s
Np|neptun|neptunium|[237]||7|actinoid|[Rn] 5f4 6d1 7s2|6,5,4,3|s
Pu|pluton|plutonium|[244]||7|actinoid|[Rn] 5f6 7s2|6,5,4,3|s
Am|ameryk|americium|[243]||7|actinoid|[Rn] 5f7 7s2|6,5,4,3|s
Cm|kiur|curium|[247]||7|actinoid|[Rn] 5f7 6d1 7s2|3|s
Bk|berkel|berkelium|[247]||7|actinoid|[Rn] 5f9 7s2|4,3|s
Cf|kaliforn|californium|[251]||7|actinoid|[Rn] 5f10 7s2|3|s
Es|einstein|einsteinium|[252]||7|actinoid|[Rn] 5f11 7s2|3|s
Fm|ferm|fermium|[257]||7|actinoid|[Rn] 5f12 7s2|3|s
Md|mendelew|mendelevium|[258]||7|actinoid|[Rn] 5f13 7s2|3,2|s
No|nobel|nobelium|[259]||7|actinoid|[Rn] 5f14 7s2|3,2|s
Lr|lorens|lawrencium|[262]||7|actinoid|[Rn] 5f14 7s2 7p1|3|s
Rf|rutherford|rutherfordium|[267]|4|7|transition|[Rn] 5f14 6d2 7s2|4|?
Db|dubn|dubnium|[268]|5|7|transition|[Rn] 5f14 6d3 7s2|5|?
Sg|seaborg|seaborgium|[269]|6|7|transition|[Rn] 5f14 6d4 7s2|6|?
Bh|bohr|bohrium|[270]|7|7|transition|[Rn] 5f14 6d5 7s2|7|?
Hs|has|hassium|[269]|8|7|transition|[Rn] 5f14 6d6 7s2|8|?
Mt|meitner|meitnerium|[277]|9|7|unknown|[Rn] 5f14 6d7 7s2||?
Ds|darmsztadt|darmstadtium|[281]|10|7|unknown|[Rn] 5f14 6d8 7s2||?
Rg|roentgen|roentgenium|[282]|11|7|unknown|[Rn] 5f14 6d9 7s2||?
Cn|kopernik|copernicium|[285]|12|7|unknown|[Rn] 5f14 6d10 7s2||?
Nh|nihon|nihonium|[286]|13|7|unknown|[Rn] 5f14 6d10 7s2 7p1||?
Fl|flerow|flerovium|[290]|14|7|unknown|[Rn] 5f14 6d10 7s2 7p2||?
Mc|moskow|moscovium|[290]|15|7|unknown|[Rn] 5f14 6d10 7s2 7p3||?
Lv|liwermor|livermorium|[293]|16|7|unknown|[Rn] 5f14 6d10 7s2 7p4||?
Ts|tenes|tennessine|[294]|17|7|unknown|[Rn] 5f14 6d10 7s2 7p5||?
Og|oganeson|oganesson|[294]|18|7|unknown|[Rn] 5f14 6d10 7s2 7p6||?`;
  const list = RAW.trim().split('\n').map((r, i) => {
    const [sym, pl, en, mass, g, p, cls, conf, ox, state] = r.split('|'), z = i + 1, group = g ? +g : null, period = +p;
    /* x, y: miejsce w układzie; lantanowce i aktynowce w dwóch rzędach pod spodem (y = 8 i 9). */
    const f = cls === 'lanthanoid' ? 57 : cls === 'actinoid' ? 89 : 0;
    return Object.freeze({ z, sym, pl, en, mass, m: parseFloat(mass.replace('[', '')), radio: mass[0] === '[', group, period, cls, conf, ox: ox ? ox.split(',').map(Number) : [], state, predicted: z >= 104, x: f ? z - f + 3 : group, y: f ? (f === 57 ? 8 : 9) : period });
  });
  const by = Object.create(null); for (const e of list) by[e.sym] = e;
  G.KapiPierwiastki = { list, by };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.KapiPierwiastki;
})(typeof window !== 'undefined' ? window : globalThis);

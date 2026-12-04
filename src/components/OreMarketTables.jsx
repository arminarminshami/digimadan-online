import './OreMarketTables.css'

const fmt = (value, digits = 0) => Number(value).toLocaleString('fa-IR', { maximumFractionDigits: digits })

const copperRows = [
  ['۰٫۵٪', 3232000], ['۱٪', 6970000], ['۲٪', 16639000], ['۲٫۵٪', 22619000], ['۳٪', 29951000], ['۵٪', 67077000],
]

const zincRows = [
  ['۵٪', 1629000], ['۳۸٪', 45694000],
]

const manganesePrices = [
  9120000, 9280000, 9600000, 11244000, 12695000, 14081000, 15408000, 16681000,
  17904000, 19081000, 20960000, 21920000, 22720000, 23389000, 24380000, 25339000,
  26270000, 27174000, 28052000, 28907000, 29738000, 30549000, 31338000, 32108000,
  32859000, 33593000, 34310000, 35011000, 35696000, 36367000, 37024000, 37667000,
]
const manganeseRows = manganesePrices.map((price, index) => [`${index + 18}٪`, price])

export const ORE_MARKET_TABLES = [
  {
    key: 'gold', title: 'طلا', material: 'کلوخه اکسیدی کانسنگ طلا', status: 'مرجع اعلامی', tone: 'gold',
    description: 'قیمت‌های دریافتی از جدول مرجع متالاین؛ واحد همه ردیف‌ها تومان به‌ازای هر تن است.',
    source: 'https://metaline.trade/exclusive-pricing/gold/', sourceLabel: 'متالاین', date: '۱۲ آذر ۱۴۰۵',
  },
  {
    key: 'copper', title: 'مس', material: 'کلوخه مس اکسیدی', status: 'مرجع اعلامی',
    description: 'جدول مرجع عیارهای منتخب کلوخه اکسیدی مس. کنسانتره مس در این جدول وارد نشده است.',
    rows: copperRows, source: 'https://metaline.trade/exclusive-pricing/copper/', sourceLabel: 'متالاین', date: '۱۲ آذر ۱۴۰۵',
  },
  {
    key: 'zinc', title: 'روی', material: 'خاک روی کربناته', status: 'قیمت پایه گزارش‌شده',
    description: 'قیمت پایه گزارش‌شده از عرضه و معاملات بورس کالا؛ قیمت نهایی همه محموله‌ها نیست.',
    rows: zincRows, source: 'https://metaline.trade/%D9%82%DB%8C%D9%85%D8%AA-%D8%AE%D8%A7%DA%A9-%D8%B1%D9%88%DB%8C-%D8%AF%D8%B1-%D8%A8%D9%88%D8%B1%D8%B3-%DA%A9%D8%A7%D9%84%D8%A7-26-%D8%B4%D9%87%D8%B1%DB%8C%D9%88%D8%B1-1404/', sourceLabel: 'متالاین / بورس کالا', date: '۲۶ شهریور ۱۴۰۴',
  },
  {
    key: 'manganese', title: 'منگنز', material: 'کلوخه منگنز', status: 'مرجع اعلامی',
    description: 'جدول عیارهای ۱۸ تا ۴۹ درصد کلوخه منگنز؛ برای نمایش جمع‌وجور، جدول قابل پیمایش است.',
    rows: manganeseRows, source: 'https://metaline.trade/exclusive-pricing/manganese/', sourceLabel: 'متالاین', date: '۲۰ بهمن ۱۴۰۴',
  },
  {
    key: 'lead', title: 'سرب', material: 'خاک و کلوخه سرب', status: 'فقط آگهی بازار', tone: 'warning',
    description: 'قیمت مرجع رسمی یا معامله قطعی عمومی پیدا نشد؛ این دو مورد صرفاً پیشنهاد آگهی هستند.',
    rows: [['۶۰٪', '۹۳۰ دلار'], ['۵۰٪', '۷۶۰ دلار'], ['۱۰٪', '۱۲٬۵۰۰٬۰۰۰ تومان']], source: 'https://iran-tejarat.com/Ads2219/Sch17948675/%D8%AE%D8%A7%DA%A9+%D8%B3%D8%B1%D8%A8.html', sourceLabel: 'ایران تجارت / متالاین', date: 'تاریخ‌های آگهی ۱۴۰۴ و ۱۴۰۵',
  },
  {
    key: 'silver', title: 'نقره', material: 'خاک، کلوخه و کنسانتره نقره', status: 'داده معتبر موجود نیست', tone: 'muted',
    description: 'در منابع عمومی بررسی‌شده، قیمت مستقل و قابل اتکایی برای خاک یا کلوخه نقره پیدا نشد. عدد آگهی سرب همراه نقره به‌عنوان قیمت نقره استفاده نشده است.',
    rows: [], source: 'https://www.jooyeshgar.com/product/det-497845', sourceLabel: 'منبع بررسی‌شده', date: 'بررسی ۱۲ آذر ۱۴۰۵',
  },
]

function Table({ rows, goldRows }) {
  const displayRows = goldRows?.map((row) => [`${fmt(row.grade, 1)} گرم/تن`, fmt(row.pricePerTon)]) || rows
  if (!displayRows?.length) return <p className="ore-table__empty">برای قیمت مرجع مستقل خاک و کلوخه این فلز، داده عمومی معتبر در دسترس نیست.</p>
  return <div className="ore-table__scroll"><table className="ore-table"><thead><tr><th>عیار</th><th>قیمت / وضعیت</th><th>واحد</th></tr></thead><tbody>{displayRows.map(([grade, price]) => <tr key={`${grade}-${price}`}><td>{grade}</td><td>{typeof price === 'number' ? fmt(price) : price}</td><td>{typeof price === 'number' ? 'تومان / تن' : 'قیمت آگهی'}</td></tr>)}</tbody></table></div>
}

export default function OreMarketTables({ goldRows = [], goldObservedAt }) {
  return <section className="ore-markets" aria-label="قیمت خاک و کلوخه فلزات در بازار ایران">
    <header className="ore-markets__head"><div><h2>قیمت مرجع خاک و کلوخه در بازار ایران</h2><p>ماشین‌حساب حذف شده و به‌جای آن، قیمت‌های منتشرشده برای مواد معدنی خام در جدول‌های زیر آمده است. هر جدول نوع داده، تاریخ و منبع خودش را دارد.</p></div><span className="ore-markets__notice">قیمت قطعی همه معاملات نیست</span></header>
    <div className="ore-markets__grid">{ORE_MARKET_TABLES.map((table) => <article className={`ore-table-card ore-table-card--${table.tone || 'default'}`} key={table.key}>
      <div className="ore-table-card__top"><div><h3>{table.title}</h3><p>{table.material}</p></div><span>{table.status}</span></div>
      <p className="ore-table-card__description">{table.description}</p>
      <Table rows={table.rows} goldRows={table.key === 'gold' ? goldRows : null} />
      <footer><span>{table.key === 'gold' && goldObservedAt ? `تاریخ منبع: ${goldObservedAt}` : table.date}</span><a href={table.source} target="_blank" rel="noreferrer">منبع: {table.sourceLabel}</a></footer>
    </article>)}</div>
    <p className="ore-markets__footnote">برای معامله واقعی، آنالیز مستقل عیار، رطوبت، ناخالصی، تناژ، محل تحویل و شرایط پرداخت لازم است. قیمت آگهی یا قیمت پایه را به‌عنوان رسید معامله قطعی تلقی نکنید.</p>
  </section>
}

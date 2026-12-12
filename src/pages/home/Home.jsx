import Hero from './Hero.jsx';
import Stats from './Stats.jsx';
import ProductsSection from './ProductsSection.jsx';
import Sale from './Sale.jsx';
import Wholesale from './Wholesale.jsx';
import Testimonials from './Testimonials.jsx';
import { useContent } from '../../context/ContentContext.jsx';

export default function Home() {
  const { c } = useContent();

  // Each dashboard-managed section can be hidden from the dashboard's Home page.
  const visible = (key) => c(`${key}.active`, true) !== false;

  return (
    <>
      {visible('hero') && <Hero />}
      {visible('stats') && <Stats />}
      <ProductsSection />
      {visible('sale') && <Sale />}
      {visible('wholesale') && <Wholesale />}
      {visible('testimonials') && <Testimonials />}
    </>
  );
}

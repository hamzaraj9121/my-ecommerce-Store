
import BestSeller from "@/components/bestSellers";
import ClosingSections from "@/components/ClosingSections";
import Footer from "@/components/footer";
import Header from "@/components/header";
import HeroSlider from '@/components/heroSlider';
import ProductSection from "@/components/ProductSection";
import ProductSlider from "@/components/productSlider";
import TopPick from "@/components/TopPick";

export default function Home() {
  return (
    <div>
      <Header></Header>
      <HeroSlider></HeroSlider>
      <ProductSlider> </ProductSlider>
      <ProductSection></ProductSection>
      <BestSeller />
      <TopPick />
      <ClosingSections />
      <Footer />
    </div>
  );
}

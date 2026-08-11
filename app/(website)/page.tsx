
import BestSeller from "@/components/bestSellers";
import ClosingSections from "@/components/ClosingSections";
import Footer from "@/components/footer";
import Header from "@/components/header";
import HeroSlider from '@/components/heroSlider';
import ProductCard from "@/components/ProductCard";
import ProductSection from "@/components/ProductSection";
import ProductSlider from "@/components/productSlider";
import CollectionStory from "@/components/sliderImages";
import TopPick from "@/components/TopPick";

export default function Home() {
  return (
    <div>
      <Header></Header>
      <HeroSlider></HeroSlider>
      <ProductSlider />
      <ProductSection></ProductSection>
      <BestSeller />
      <CollectionStory />
      <TopPick />
      <ClosingSections />
      <Footer />
    </div>
  );
}

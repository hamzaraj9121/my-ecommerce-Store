
import BestSeller from "@/components/bestSellers";
import Header from "@/components/header";
import HeroSlider from "@/components/heroSlider";
import ProductSection from "@/components/ProductSection";
import TopPick from "@/components/TopPick";
import Image from "next/image";   

export default function Home() {
  return (
    <div>
     <Header></Header>
     <HeroSlider ></HeroSlider>
     <TopPick></TopPick>
     <ProductSection></ProductSection>
     <BestSeller></BestSeller>
    </div>
  );
}

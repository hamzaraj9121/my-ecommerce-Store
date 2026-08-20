
import BestSeller from "@/components/bestSellers";
import ClosingSections from "@/components/ClosingSections";
import Footer from "@/components/footer";

import HeroSlider from "@/components/desktop/deskHero";
import ProductCard from "@/components/ProductCard";
import ProductSection from "@/components/ProductSection";
import ProductSlider from "@/components/productSlider";
import CollectionStory from "@/components/mobile/sliderImages";

import TopPick from "@/components/TopPick";
import DesktopUser from "@/components/desktop/desktoptUserProduct";
import ShopByCategory from "@/components/desktop/shopByCatagory";
import ShopByCategoryMobile from "@/components/mobile/shopBycatgry";
import CustomerTestimonials from "@/components/desktop/restominols";
import CustomerSubscription from "@/components/CustomerSubsc";
import Header from "@/components/mobile/MHeadr";
import DHeader from "@/components/desktop/Dheader";
import MobileHero from "@/components/mobile/mobileheroSlider";


export default function Home() {
  return (
    <div>
       
        <div className="hidden md:block">
        <DHeader/>
          <HeroSlider/>
      </div>

      
      <div className="block md:hidden">
        <Header/>
        <MobileHero></MobileHero>
      </div>
      
      <ProductSlider />
      <ProductSection></ProductSection>
      <BestSeller />

           <div className="block md:hidden">

       
        <CollectionStory />
        <ShopByCategoryMobile />
           </div>

      <div className="hidden md:block">
          <ShopByCategory></ShopByCategory>
        <DesktopUser/>
          <CustomerTestimonials></CustomerTestimonials>
</div>


    
      <TopPick />
      <CustomerSubscription/>
     
      <Footer />
    </div>
  );
}

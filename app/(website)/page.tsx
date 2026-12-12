

import ClosingSections from "@/components/ClosingSections";
import Footer from "@/components/footer";
import Header from "@/components/Header";

import HeroSlider from "@/components/desktop/deskHero";
import ProductSection from "@/components/ProductSection";
import ProductSlider from "@/components/productSlider";
import CollectionStory from "@/components/mobile/sliderImages";

import TopPick from "@/components/TopPick";
import DesktopUser from "@/components/desktop/desktoptUserProduct";
import ShopByCategory from "@/components/desktop/shopByCatagory";
import ShopByCategoryMobile from "@/components/mobile/shopBycatgry";
import CustomerTestimonials from "@/components/desktop/restominols";
import CustomerSubscription from "@/components/CustomerSubsc";
import MobileHero from "@/components/mobile/mobileheroSlider";
import CustomerChat from "@/components/chat/CustomerChat";


export default function Home() {
  return (
    <div>
      <Header />
       
        <div className="hidden md:block">
          <HeroSlider/>
      </div>

      
      <div className="block md:hidden">
        <MobileHero></MobileHero>
      </div>
      
      <ProductSlider />
      <ProductSection></ProductSection>
      

           <div className="block md:hidden">

       
        <CollectionStory />
        <ShopByCategoryMobile />
           </div>

      <div className="hidden md:block">
          <ShopByCategory></ShopByCategory>
      <TopPick />
        <DesktopUser/>
          <CustomerTestimonials></CustomerTestimonials>
</div>


    
      <CustomerChat />
      <CustomerSubscription/>
     
      <Footer />
    </div>
  );
}

// import { NextResponse } from "next/server";
// import { connectDB } from "@/lib/mongoDB";
// import Product from "@/models/product";

// export async function GET() {
//   try {
//     await connectDB();

//     const products = await Product.find().sort({ createdAt: -1 });

//     return NextResponse.json(products);
//   } catch (error) {
//     console.error(error);

//     return NextResponse.json(
//       { message: "Failed to fetch products" },
//       { status: 500 }
//     );
//   }
// }
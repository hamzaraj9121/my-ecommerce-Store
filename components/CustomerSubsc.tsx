"use client";

import { useState } from "react";

export default function CustomerSubscription() {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Your API / newsletter logic here
    console.log("Subscribed:", email);
  };

  return (
    <section className="w-full bg-[#f5f3ee]">

      <div
        className="
          max-w-7xl
          mx-auto
          px-6
          sm:px-10
          lg:px-16
          xl:px-24
          py-20
          sm:py-24
          lg:py-28
          text-center
        "
      >

        {/* SMALL TOP TEXT */}
        <p
          className="
            text-[11px]
            sm:text-xs
            tracking-[0.35em]
            text-gray-700
            uppercase
            mb-7
          "
        >
          GET 10% OFF YOUR FIRST ORDER
        </p>


        {/* MAIN HEADING */}
        <h2
          className="
            text-2xl
            sm:text-3xl
            lg:text-4xl
            xl:text-5xl
            font-light
            tracking-tight
            text-gray-900
            leading-tight
          "
        >
          New colours land every few weeks.
        </h2>


        {/* DESCRIPTION */}
        <p
          className="
            mt-7
            text-base
            sm:text-md
            lg:text-l
            text-gray-600
          "
        >
          Be first to know. One discount per order.
        </p>


        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className="
            max-w-xl
            mx-auto
            mt-14
            flex
            flex-col
            sm:flex-row
            gap-5
            sm:gap-6
            text-left
          "
        >

          {/* EMAIL */}
          <div className="flex-1">

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              className="
                w-full
                bg-transparent
                border-0
                border-b
                border-gray-400
                px-0
                py-4
                text-base
                sm:text-md
                text-gray-800
                placeholder:text-gray-600
                focus:outline-none
                focus:border-gray-900
                transition
              "
            />

          </div>


          {/* BUTTON */}
          <button
            type="submit"
            className="
              w-full
              sm:w-[150px]
              lg:w-[180px]
              h-[58px]
              bg-[#111]
              text-white
              text-xs
              sm:text-sm
              tracking-[0.15em]
              uppercase
              hover:bg-gray-800
              transition
              duration-300
            "
          >
            GET MY CODE
          </button>

        </form>


        {/* BOTTOM TEXT */}
        <p
          className="
            mt-7
            text-[10px]
            sm:text-xs
            tracking-[0.35em]
            text-gray-600
            uppercase
          "
        >
          NO SPAM. UNSUBSCRIBE ANY TIME.
        </p>

      </div>

    </section>
  );
}
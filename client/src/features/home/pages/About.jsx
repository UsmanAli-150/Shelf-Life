
import { Leaf, Heart, ShoppingBag } from 'lucide-react'

function About() {
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-16">
      <div className="mx-auto max-w-5xl">

        <div className="text-center">
          <p className="font-semibold text-green-700">
            ABOUT SHELFLIFE
          </p>

          <h1 className="mt-3 text-4xl font-bold text-gray-900">
            Making Food Waste a Thing of the Past
          </h1>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-gray-600">
            ShelfLife connects local stores with customers to rescue
            near-expiry food through affordable deals and mystery boxes.
            Our goal is to reduce food waste while making quality food
            more accessible.
          </p>
        </div>

        <div className="mt-14 grid gap-8 md:grid-cols-3">

          <div className="rounded-2xl bg-white p-7 text-center shadow-sm">
            <Leaf className="mx-auto text-green-700" size={36} />
            <h2 className="mt-4 text-xl font-bold">Reduce Food Waste</h2>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Help local stores sell food that might otherwise go to waste.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-7 text-center shadow-sm">
            <Heart className="mx-auto text-green-700" size={36} />
            <h2 className="mt-4 text-xl font-bold">Save Money</h2>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Discover quality food at discounted prices.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-7 text-center shadow-sm">
            <ShoppingBag className="mx-auto text-green-700" size={36} />
            <h2 className="mt-4 text-xl font-bold">Rescue Food</h2>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Explore discounted deals and exciting mystery boxes.
            </p>
          </div>

        </div>
      </div>
    </main>
  )
}

export default About

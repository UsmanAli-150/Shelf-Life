
import { Leaf, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="bg-[#173F2A] text-white">

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">

        {/* Brand */}
        <div>
          <Link to="/" className="flex items-center gap-2">
            <Leaf size={28} className="text-green-300" />
            <span className="text-2xl font-bold">ShelfLife</span>
          </Link>

          <p className="mt-5 max-w-xs text-sm leading-7 text-green-100">
            Saving food, saving money and creating a more sustainable future.
            Discover amazing local food deals with ShelfLife.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="mb-5 text-lg font-bold">Quick Links</h3>

          <ul className="space-y-3 text-sm text-green-100">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/products" className="hover:text-white">Explore Deals</Link></li>
            <li><Link to="/boxes" className="hover:text-white">Mystery Boxes</Link></li>
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            <li><Link to="/login" className="hover:text-white">Login</Link></li>
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h3 className="mb-5 text-lg font-bold">Categories</h3>

          <ul className="space-y-3 text-sm text-green-100">
            <li><Link to="/products?category=bakery" className="hover:text-white">Bakery</Link></li>
            <li><Link to="/products?category=cakes-desserts" className="hover:text-white">Cakes & Desserts</Link></li>
            <li><Link to="/products?category=fruits-veg" className="hover:text-white">Fruits & Veg</Link></li>
            <li><Link to="/products?category=meals-drinks" className="hover:text-white">Meals & Drinks</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h3 className="mb-5 text-lg font-bold">Contact Us</h3>

          <ul className="space-y-4 text-sm text-green-100">
            <li className="flex items-center gap-3">
              <Mail size={18} />
              support@shelflife.com
            </li>

            <li className="flex items-center gap-3">
              <Phone size={18} />
              +92 41 000 0000
            </li>

            <li className="flex items-center gap-3">
              <MapPin size={18} />
              Faisalabad, Pakistan
            </li>
          </ul>
        </div>

      </div>

      {/* Copyright */}
      <div className="border-t border-green-700">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-6 py-5 text-sm text-green-200 sm:flex-row">
          <p>© 2026 ShelfLife. All rights reserved.</p>
          <p>Save Food. Save Money. Save the Planet.</p>
        </div>
      </div>

    </footer>
  )
}

export default Footer

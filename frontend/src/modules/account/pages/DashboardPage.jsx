import React from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Download,
  MapPin,
  User,
  Heart,
  LogOut,
} from 'lucide-react';
import NoticeBanner from '../components/NoticeBanner';
import DashboardCard from '../components/DashboardCard';
import { mockUser } from '../mock/accountData';
import { useNavigationStore } from '../../shared/store/navigationStore';

/** 3×2 grid of account section cards */
const CARDS = [
  { label: 'Orders',          icon: <ClipboardList className="w-10 h-10" />, to: '/my-account/orders'          },
  { label: 'Downloads',       icon: <Download       className="w-10 h-10" />, to: '/my-account/downloads'       },
  { label: 'Addresses',       icon: <MapPin         className="w-10 h-10" />, to: '/my-account/addresses'       },
  { label: 'Account details', icon: <User           className="w-10 h-10" />, to: '/my-account/account-details' },
  { label: 'Wishlist',        icon: <Heart          className="w-10 h-10" />, to: '/my-account/wishlist'        },
  { label: 'Logout',          icon: <LogOut         className="w-10 h-10" />, to: '/my-account/logout'          },
];

/**
 * DashboardPage
 * The main landing page for /my-account.
 * Shows temp-password notice, greeting, description, and 6 section cards.
 */
export default function DashboardPage() {
  const storeUser = useNavigationStore((state) => state.user);
  const user = storeUser ? { ...mockUser, ...storeUser } : mockUser;

  return (
    <div>
      {/* Temporary password notice */}
      {user.hasTemporaryPassword && (
        <NoticeBanner
          message="Your account with witty prints is using a temporary password. We emailed you a link to change your password."
        />
      )}

      {/* Greeting */}
      <p className="text-sm text-gray-700 mb-3">
        Hello{' '}
        <strong className="text-gray-900">{user.displayName}</strong>{' '}
        <span className="text-gray-500">
          (not {user.displayName}?{' '}
          <Link
            to="/my-account/logout"
            className="text-[#5b3d8e] hover:underline"
          >
            Log out
          </Link>
          )
        </span>
      </p>

      {/* Description */}
      <p className="text-sm text-gray-700 mb-6 leading-relaxed">
        From your account dashboard you can view your{' '}
        <Link to="/my-account/orders" className="text-[#5b3d8e] hover:underline font-medium">
          recent orders
        </Link>
        , manage your{' '}
        <Link to="/my-account/addresses" className="text-[#5b3d8e] hover:underline font-medium">
          shipping and billing addresses
        </Link>
        , and{' '}
        <Link to="/my-account/account-details" className="text-[#5b3d8e] hover:underline font-medium">
          edit your password and account details
        </Link>
        .
      </p>

      {/* 3×2 Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {CARDS.map((card) => (
          <DashboardCard
            key={card.label}
            icon={card.icon}
            label={card.label}
            to={card.to}
          />
        ))}
      </div>
    </div>
  );
}

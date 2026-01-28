import React from "react";
import { Button } from "@/components/ui/button";
import { LineChart, Shield, Wallet } from "lucide-react";

export const PreApprovedOffers: React.FC = () => {
  const offers = [
    {
      id: 1,
      type: 'Mutual Funds',
      title: 'SIP Starter Pack',
      subtitle: 'Goal-based mutual fund SIPs',
      amount: 'From ₹500/mo',
      features: ['Curated funds', 'Auto SIP', 'Easy pause/modify'],
      badge: 'Personalized',
      badgeColor: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      gradient: 'from-blue-500 to-cyan-500',
      Icon: LineChart,
      expiresIn: '7 days'
    },
    {
      id: 2,
      type: 'NPS',
      title: 'NPS Payroll Boost',
      subtitle: 'Enable monthly contributions',
      amount: 'From ₹1,000/mo',
      features: ['Payroll auto-debit', 'Long-term planning', 'Nominee support'],
      badge: 'Recommended',
      badgeColor: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      gradient: 'from-orange-500 to-red-500',
      Icon: Wallet,
      expiresIn: '5 days'
    },
    {
      id: 3,
      type: 'Insurance',
      title: 'Top-up Insurance',
      subtitle: 'Add extra health cover over your base policy',
      amount: 'From ₹150/mo',
      features: ['Low premium top-up', 'Cashless network', 'Instant e-card'],
      badge: 'Limited time',
      badgeColor: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      gradient: 'from-purple-500 to-pink-500',
      Icon: Shield,
      expiresIn: '10 days'
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recommended Offers</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Curated for your salary profile and goals</p>
        </div>
        <button className="text-primary dark:text-primary/80 hover:underline text-xs font-medium">
          View all →
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow"
          >
            {/* Card Header with Gradient */}
            <div className={`bg-gradient-to-br ${offer.gradient} p-4 text-white relative`}>
              <div className="absolute top-3 right-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${offer.badgeColor} bg-white/90`}>
                  {offer.badge}
                </span>
              </div>
              <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center mb-2">
                <offer.Icon className="w-4 h-4 text-white" />
              </div>
              <p className="text-sm opacity-90 mb-1">{offer.type}</p>
              <h3 className="text-lg font-bold mb-1">{offer.title}</h3>
              <p className="text-sm opacity-80">{offer.subtitle}</p>
              <p className="text-xl font-bold mt-2">{offer.amount}</p>
            </div>

            {/* Card Body */}
            <div className="p-4">
              <ul className="space-y-1.5 mb-4">
                {offer.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start text-sm text-gray-700 dark:text-gray-300">
                    <svg className="w-4 h-4 text-green-500 mr-1.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Expires in {offer.expiresIn}
                </span>
              </div>

              <Button size="sm" className="w-full">Get Started</Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

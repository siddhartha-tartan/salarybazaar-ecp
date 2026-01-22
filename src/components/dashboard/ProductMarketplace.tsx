import React, { useState } from "react";
import { Building2, LineChart, Shield, Wallet } from "lucide-react";

export const ProductMarketplace: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All', Icon: Building2 },
    { id: 'salary', label: 'Salary Account', Icon: Building2 },
    { id: 'investments', label: 'Mutual Funds', Icon: LineChart },
    { id: 'retirement', label: 'NPS', Icon: Wallet },
    { id: 'insurance', label: 'Insurance', Icon: Shield },
  ];

  const products = [
    {
      id: 1,
      category: 'salary',
      Icon: Building2,
      name: 'Corporate Salary Account',
      description: 'Salary account with corporate onboarding support',
      rate: 'Zero balance',
      features: ['Auto salary credit', 'UPI + debit card', 'Fast-track activation'],
      badge: 'Recommended',
      badgeColor: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    },
    {
      id: 2,
      category: 'insurance',
      Icon: Shield,
      name: 'Group Health Insurance',
      description: 'Family floater coverage for employees',
      rate: '₹10L coverage',
      features: ['Cashless network', 'Paperless onboarding', 'Add dependents'],
      badge: 'Recommended',
      badgeColor: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    },
    {
      id: 3,
      category: 'insurance',
      Icon: Shield,
      name: 'Term Life Insurance',
      description: 'Pure protection for long-term security',
      rate: 'Up to ₹1 Cr',
      features: ['Instant issuance', 'Nominee support', 'Low-cost premiums'],
      badge: 'New',
      badgeColor: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    },
    {
      id: 4,
      category: 'investments',
      Icon: LineChart,
      name: 'Mutual Funds',
      description: 'Curated funds for your goals and risk profile',
      rate: 'SIP from ₹500',
      features: ['Auto SIP', 'Easy pause/modify', 'Goal tracking'],
      badge: 'Popular',
      badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    },
    {
      id: 5,
      category: 'retirement',
      Icon: Wallet,
      name: 'National Pension System (NPS)',
      description: 'Retirement savings with tax benefits',
      rate: 'Tier I account',
      features: ['Payroll contributions', 'Flexible top-ups', 'Long-term planning'],
      badge: 'Retirement',
      badgeColor: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    },
    {
      id: 6,
      category: 'salary',
      Icon: Building2,
      name: 'Salary Account Upgrade Request',
      description: 'Submit a request to convert your account to salary account',
      rate: 'HR approval',
      features: ['Pre-filled details', 'Status tracking', 'Notifications'],
      badge: 'Fast',
      badgeColor: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    },
  ];

  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(p => p.category === selectedCategory);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Product Marketplace</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Salary account, mutual funds, NPS, and insurance — in one place</p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex overflow-x-auto gap-3 mb-8 pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-all ${
              selectedCategory === cat.id
                ? 'bg-primary text-white shadow-lg scale-105'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <span className="inline-flex items-center"><cat.Icon className="w-4 h-4 mr-1" /></span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="grid md:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all hover:scale-105 overflow-hidden group cursor-pointer"
          >
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <product.Icon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${product.badgeColor}`}>
                  {product.badge}
                </span>
              </div>

              <h3 className="font-bold text-gray-900 dark:text-white mb-2">{product.name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{product.description}</p>

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg px-3 py-2 mb-4">
                <p className="text-sm font-bold text-blue-900 dark:text-blue-300">{product.rate}</p>
              </div>

              <ul className="space-y-1 mb-4">
                {product.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center text-xs text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-green-500 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <button className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white group-hover:bg-primary group-hover:text-white font-medium py-2 rounded-lg transition-colors text-sm">
                Learn More
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">No products found in this category</p>
        </div>
      )}
    </div>
  );
};

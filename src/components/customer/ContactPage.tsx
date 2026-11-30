import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Phone, Mail, MapPin, Clock, Send, MessageCircle, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const { settings, showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      showToast('Please fill out all required fields', 'warning');
      return;
    }

    setSubmitted(true);
    showToast('Your message has been received! Our support agent will call you soon.', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
          Contact Customer Care
        </h1>
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          We are here to assist with orders, sizing advice, product questions, and courier delivery support.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Info Cards */}
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-gray-900">Head Office & Boutique</h3>

            <div className="space-y-3 text-xs text-gray-600">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-black shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gray-900">Ibraat&apos;s Collection</p>
                  <p>{settings.address}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-black shrink-0" />
                <div>
                  <p className="font-bold text-gray-900">Customer Helpline</p>
                  <p>{settings.phone}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-black shrink-0" />
                <div>
                  <p className="font-bold text-gray-900">Email Address</p>
                  <p>{settings.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-black shrink-0" />
                <div>
                  <p className="font-bold text-gray-900">Operating Hours</p>
                  <p>10:00 AM - 10:00 PM (Saturday - Friday)</p>
                </div>
              </div>
            </div>

            {/* Direct Helpline Actions */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <a
                href={`tel:${settings.phone}`}
                className="flex-1 py-2.5 px-4 bg-black hover:bg-gray-800 text-white rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors text-center"
              >
                <Phone className="w-4 h-4" />
                <span>Call Hotline</span>
              </a>
              <a
                href={`mailto:${settings.email}`}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors text-center"
              >
                <Mail className="w-4 h-4" />
                <span>Send Email</span>
              </a>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs">
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-gray-900">Thank You!</h3>
              <p className="text-xs text-gray-500">
                Your message has been forwarded to our Dhaka boutique support team. We will reach back to you shortly.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-2 text-xs font-bold text-black underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <h3 className="font-bold text-sm text-gray-900">Send an Inquiry</h3>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Farhana Hossain"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Phone Number (Bangladesh) *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Order inquiry, fabric advice, exchange..."
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Message *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="How can we help you today?"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-full text-xs shadow-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Inquiry</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

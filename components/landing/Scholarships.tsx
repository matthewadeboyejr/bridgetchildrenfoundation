'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { GraduationCap, Microscope, BookOpen, ChevronRight } from 'lucide-react'
import Link from 'next/link'

const programs = [
  {
    title: "Secondary Excellence",
    category: "High School",
    desc: "Comprehensive support for exceptionally gifted students in secondary education, covering tuition, books, and educational materials.",
    icon: <BookOpen size={24} />,
    color: "from-blue-500 to-blue-600",
    stats: "200+ Students"
  },
  {
    title: "Tertiary Scholars",
    category: "University",
    desc: "Full and partial scholarships for undergraduate students demonstrating academic brilliance and leadership potential in higher institutions.",
    icon: <GraduationCap size={24} />,
    color: "from-primary-600 to-primary-700",
    stats: "150+ Scholars"
  },
  {
    title: "Science & Innovation",
    category: "STEM Focus",
    desc: "Dedicated grants for students pursuing excellence in Science, Technology, Engineering, and Mathematics to fuel future innovation.",
    icon: <Microscope size={24} />,
    color: "from-emerald-600 to-emerald-700",
    stats: "100+ Researchers"
  }
]

export const Scholarships = () => {
  return (
    <section className="py-24 bg-white dark:bg-primary-950">
      <div className="container mx-auto px-6">
        <div className="max-w-4xl mb-20">
          <span className="text-[11px] font-black uppercase tracking-[0.4em] text-primary-500 mb-6 block">Our Programs</span>
          <h2 className="text-4xl md:text-7xl font-bold text-primary-900 dark:text-white tracking-tighter uppercase leading-[0.8] italic mb-10">
            Investing in <br />
            Great Minds.
          </h2>
          <p className="text-primary-700/60 dark:text-primary-300/60 font-medium max-w-xl italic text-lg leading-relaxed">
            We provide more than just financial support; we invest in the future of individuals who have the potential to change the world.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {programs.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group relative h-full min-h-[450px] rounded-[3rem] p-10 flex flex-col justify-between overflow-hidden bg-primary-50 dark:bg-primary-900/40 border border-primary-100 dark:border-primary-800 hover:border-primary-300 dark:hover:border-primary-600 transition-all duration-500"
            >
              {/* Background Glow */}
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${item.color} opacity-0 group-hover:opacity-10 blur-2xl transition-opacity duration-500`} />

              <div>
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.color} text-white flex items-center justify-center shadow-lg mb-8`}>
                  {item.icon}
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-primary-500 dark:text-primary-400 mb-2 block">{item.category}</span>
                <h3 className="text-2xl font-bold text-primary-900 dark:text-white mb-6 uppercase tracking-tighter italic leading-none">{item.title}</h3>
                <p className="text-primary-700/70 dark:text-primary-300/60 text-sm font-medium leading-relaxed italic">
                  {item.desc}
                </p>
              </div>

              <div className="mt-10 pt-6 border-t border-primary-200/50 dark:border-primary-800/50 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest">Impact</p>
                  <p className="text-sm font-black text-primary-900 dark:text-white uppercase italic">{item.stats}</p>
                </div>
                <Link 
                  href="/register" 
                  className="w-12 h-12 rounded-full border border-primary-200 dark:border-primary-800 flex items-center justify-center text-primary-900 dark:text-white hover:bg-primary-900 hover:text-white hover:border-primary-900 transition-all"
                >
                  <ChevronRight size={20} />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-20 p-10 md:p-16 rounded-[4rem] bg-primary-900 text-white relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-12">
          {/* Decorative pattern */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl -mr-48 -mt-48 pointer-events-none" />
          
          <div className="max-w-2xl relative z-10">
            <h4 className="text-2xl md:text-4xl font-bold uppercase tracking-tighter italic leading-none mb-4">
              Empowerment Through <br />
              Education.
            </h4>
            <p className="text-primary-100/60 font-medium text-sm md:text-base italic max-w-md">
              Are you an administrator or a school representative looking to partner with us to support your brightest students?
            </p>
          </div>

          <div className="relative z-10">
            <Link 
              href="/register" 
              className="px-10 py-5 bg-white text-primary-900 rounded-full font-black uppercase tracking-widest text-xs hover:bg-primary-100 transition-all inline-flex items-center gap-3 shadow-xl shadow-black/20"
            >
              Partner With Us
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

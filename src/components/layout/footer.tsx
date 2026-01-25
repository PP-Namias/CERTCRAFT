"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";

export default function Footer() {
  const router = useRouter();

  return (
    <footer className="container mx-auto px-4 py-12 mt-32 border-t border-(--neutral-200) dark:border-(--neutral-800) relative z-10">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-(--primary-500) to-(--primary-600) shadow-lg">
                <Image src="/logo.png" alt="CERTCRAFT Logo" width={24} height={24} className="object-contain" />
              </div>
              <span className="text-2xl font-bold text-(--primary-700) dark:text-(--primary-300)" style={{ fontFamily: "Merriweather, serif" }}>
                CERTCRAFT
              </span>
            </div>
            <p className="text-(--neutral-600) dark:text-(--neutral-400) mb-4 max-w-sm">
              The most user-friendly, feature-rich, and accessible certificate generation platform. 100% free and open source.
            </p>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-(--primary-500) text-(--primary-500)" />
                ))}
              </div>
              <span className="text-sm text-(--neutral-600) dark:text-(--neutral-400)">Open Source</span>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-(--neutral-800) dark:text-(--neutral-100) mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm text-(--neutral-600) dark:text-(--neutral-400)">
              <li><button onClick={() => router.push("/login")} className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">Get Started</button></li>
              <li><button onClick={() => router.push("/dashboard")} className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">Dashboard</button></li>
              <li><button onClick={() => router.push("/tutorials")} className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">Tutorials</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-(--neutral-800) dark:text-(--neutral-100) mb-4">Resources</h4>
            <ul className="space-y-2 text-sm text-(--neutral-600) dark:text-(--neutral-400)">
              <li><a href="#" className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">Documentation</a></li>
              <li><a href="https://github.com/PP-Namias/CERTCRAFT" target="_blank" rel="noopener noreferrer" className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">GitHub Repository</a></li>
              <li><a href="https://github.com/PP-Namias/CERTCRAFT/issues" target="_blank" rel="noopener noreferrer" className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">Report Issues</a></li>
              <li><a href="https://www.linkedin.com/in/pp-namias/" target="_blank" rel="noopener noreferrer" className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">LinkedIn</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-(--neutral-200) dark:border-(--neutral-800)">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-(--neutral-600) dark:text-(--neutral-400) text-sm">
            <p>© 2025 CERTCRAFT. Open Source Project under MIT License.</p>
            <div className="flex items-center gap-4">
              <a href="https://github.com/PP-Namias" target="_blank" rel="noopener noreferrer" className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">
                @PP-Namias
              </a>
              <div className="w-1 h-1 rounded-full bg-(--neutral-400)"></div>
              <a href="mailto:pp.namias@gmail.com" className="hover:text-(--primary-600) dark:hover:text-(--primary-400) transition-colors">
                pp.namias@gmail.com
              </a>
            </div>
          </div>
          <p className="text-xs text-center mt-4 text-(--neutral-500) dark:text-(--neutral-500)">
            Developed by Jhon Keneth Namias - Full-Stack Developer | CS Student, University of Caloocan City
          </p>
        </div>
      </div>
    </footer>
  );
}

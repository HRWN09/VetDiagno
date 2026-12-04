export default function AboutPage() {
  return (
    <div className="grid grid-cols-3 gap-5 w-full max-md:grid-cols-1">
      <div className="flex flex-col items-center text-center gap-4 p-8 bg-white/[0.03] rounded-dock border border-white/10 transition-transform duration-[200ms] hover:-translate-y-2.5 hover:bg-white/[0.06]">
        <div className="text-5xl">🎯</div>
        <h3 className="text-lg font-semibold">Our Mission</h3>
        <p className="text-white/60">Empowering veterinary decisions with high-precision artificial intelligence.</p>
      </div>
      <div className="flex flex-col items-center text-center gap-4 p-8 bg-white/[0.03] rounded-dock border border-white/10 transition-transform duration-[200ms] hover:-translate-y-2.5 hover:bg-white/[0.06]">
        <div className="text-5xl">🧬</div>
        <h3 className="text-lg font-semibold">The Tech</h3>
        <p className="text-white/60">Machine learning models trained on extensive clinical case data.</p>
      </div>
      <div className="flex flex-col items-center text-center gap-4 p-8 bg-white/[0.03] rounded-dock border border-white/10 transition-transform duration-[200ms] hover:-translate-y-2.5 hover:bg-white/[0.06]">
        <div className="text-5xl">🛡️</div>
        <h3 className="text-lg font-semibold">Privacy First</h3>
        <p className="text-white/60">All data is processed locally within your secure environment.</p>
      </div>
      <div className="col-span-3 max-md:col-span-1 flex flex-col items-center text-center gap-4 p-8 bg-white/[0.03] rounded-dock border border-white/10 transition-transform duration-[200ms] hover:-translate-y-2.5 hover:bg-white/[0.06]">
        <div className="text-5xl">👨‍⚕️</div>
        <h3 className="text-lg font-semibold">The Team</h3>
        <p className="text-white/60">Developed by Hrwn09 &amp; Group. Pushing the boundaries of academic research in veterinary AI.</p>
      </div>
    </div>
  )
}

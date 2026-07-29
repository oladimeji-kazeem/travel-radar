const FirebaseBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
    <div className="orb orb-sky w-[500px] h-[500px] -top-40 -left-20" />
    <div className="orb orb-sunset w-[400px] h-[400px] top-1/3 right-[-100px]" />
    <div className="orb orb-mixed w-[350px] h-[350px] bottom-20 left-1/4" />
    <div className="orb orb-sky w-[300px] h-[300px] top-2/3 right-1/3" style={{ animationDelay: '-5s' }} />
    <div className="orb orb-sunset w-[250px] h-[250px] top-10 right-1/4" style={{ animationDelay: '-10s' }} />
  </div>
);

export default FirebaseBackground;

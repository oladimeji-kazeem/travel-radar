import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  Search, 
  ArrowLeft, 
  CheckCircle2, 
  X, 
  ChevronRight, 
  Upload,
  Sparkles,
  Building
} from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const Careers = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("All");
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  
  // Application Form States
  const [applicantName, setApplicantName] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [applicantPhone, setApplicantPhone] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Load Job Openings
  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ["active-jobs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  // Apply Mutation
  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!applicantName.trim() || !applicantEmail.trim() || !resumeFile) {
        throw new Error("Name, email, and resume are required.");
      }

      // 1. Upload Resume to Storage Bucket 'job-resumes'
      const fileExt = resumeFile.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
      const filePath = `resumes/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from("job-resumes")
        .upload(filePath, resumeFile);

      if (uploadError) throw new Error(`Resume upload failed: ${uploadError.message}`);

      // Get Resume URL
      const { data: urlData } = supabase.storage
        .from("job-resumes")
        .getPublicUrl(filePath);

      const resumeUrl = urlData.publicUrl;

      // 2. Insert application details into database
      const { error: insertError } = await supabase
        .from("job-applications")
        .insert({
          job_id: selectedJob.id,
          full_name: applicantName,
          email: applicantEmail,
          phone: applicantPhone || null,
          resume_url: resumeUrl,
          cover_letter: coverLetter || null
        });

      if (insertError) throw insertError;
    },
    onSuccess: () => {
      setIsSubmitted(true);
      toast.success("Application submitted successfully!");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit application.");
    }
  });

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyMutation.mutate();
  };

  const resetForm = () => {
    setApplicantName("");
    setApplicantEmail("");
    setApplicantPhone("");
    setResumeFile(null);
    setCoverLetter("");
    setIsSubmitted(false);
    setShowApplyModal(false);
  };

  // Get unique departments for filters
  const departments = ["All", ...Array.from(new Set(jobs?.map(j => j.department) || []))];

  // Filtered jobs
  const filteredJobs = jobs?.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          job.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === "All" || job.department === selectedDept;
    return matchesSearch && matchesDept;
  }) || [];

  return (
    <div className="min-h-screen relative flex flex-col">
      <FirebaseBackground />
      <Navbar />

      <main className="flex-1 container py-12 max-w-5xl">
        {selectedJob ? (
          /* ========================================================
             JOB DETAILS VIEW
             ======================================================== */
          <div className="bg-card/40 backdrop-blur-xl border border-border border-t-2 border-t-[#20a6eb] rounded-3xl p-6 md:p-10 shadow-sm transition-all duration-300">
            <button 
              onClick={() => setSelectedJob(null)}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-8 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to open roles
            </button>

            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-border mb-8">
              <div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-3">
                  {selectedJob.department}
                </span>
                <h1 className="font-heading font-extrabold text-3xl md:text-4xl text-foreground mb-3">{selectedJob.title}</h1>
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-primary" /> {selectedJob.location}</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-primary" /> {selectedJob.type}</span>
                </div>
              </div>
              <button 
                onClick={() => setShowApplyModal(true)}
                className="px-8 py-3.5 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-opacity shrink-0 shadow-lg shadow-primary/20 text-center"
              >
                Apply for this role
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
              <div className="lg:col-span-2 space-y-8">
                <div>
                  <h3 className="font-heading font-bold text-xl text-foreground mb-3">Role Overview</h3>
                  <div 
                    className="text-muted-foreground leading-relaxed prose prose-sm dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: selectedJob.description }}
                  />
                </div>

                {selectedJob.requirements && (
                  <div>
                    <h3 className="font-heading font-bold text-xl text-foreground mb-4">Requirements & Experience</h3>
                    <div 
                      className="text-muted-foreground leading-relaxed prose prose-sm dark:prose-invert max-w-none"
                      dangerouslySetInnerHTML={{ __html: selectedJob.requirements }}
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="bg-muted/30 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-6 space-y-6">
                  <div>
                    <h4 className="font-heading font-bold text-lg text-foreground mb-3 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#20a6eb]" /> Perks & Benefits
                    </h4>
                    {selectedJob.benefits ? (
                      <div 
                        className="text-muted-foreground leading-relaxed prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: selectedJob.benefits }}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">Competitive benefits package, global travel perks, and flexible workspace arrangements.</p>
                    )}
                  </div>

                  <div className="border-t border-border pt-6">
                    <h5 className="font-semibold text-sm text-foreground mb-1.5">Employment Type</h5>
                    <p className="text-sm text-muted-foreground">{selectedJob.type}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================
             OPEN ROLES SEARCH & LIST VIEW
             ======================================================== */
          <div className="space-y-12">
            {/* Hero Banner */}
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <h1 className="font-heading font-black text-4xl md:text-5xl text-foreground tracking-tight leading-none">
                Build the Future of <span className="bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">Travel Media</span>
              </h1>
              <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
                Join a dynamic, fast-paced editorial and tech team dedicated to delivering top-tier aviation analysis and flight updates to millions worldwide.
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col md:flex-row items-center gap-4 bg-card/30 border border-border border-t-2 border-t-[#20a6eb] p-4 rounded-2xl">
              <div className="flex-1 flex items-center gap-3 w-full bg-muted/50 border border-border rounded-xl px-3 py-2">
                <Search className="w-5 h-5 text-muted-foreground" />
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search open roles..." 
                  className="bg-transparent text-sm w-full outline-none placeholder:text-muted-foreground text-foreground"
                />
              </div>
              <div className="flex flex-wrap gap-2 w-full md:w-auto shrink-0 justify-center">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    onClick={() => setSelectedDept(dept)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                      selectedDept === dept 
                        ? "bg-primary text-primary-foreground border-primary shadow-sm" 
                        : "bg-background/50 hover:bg-muted border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>

            {/* Jobs List */}
            {jobsLoading ? (
              <div className="text-center py-12 text-muted-foreground">Loading job openings...</div>
            ) : filteredJobs.length === 0 ? (
              <div className="text-center py-12 bg-card/25 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl space-y-2">
                <Briefcase className="w-8 h-8 mx-auto text-muted-foreground/60" />
                <h4 className="font-bold text-foreground">No roles match your search</h4>
                <p className="text-sm text-muted-foreground">Try modifying your filters or check back later.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredJobs.map((job) => (
                  <div 
                    key={job.id} 
                    onClick={() => setSelectedJob(job)}
                    className="group bg-card/30 border border-border border-l-2 border-l-[#20a6eb] hover:border-[#20a6eb]/50 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:shadow-md hover:shadow-[#20a6eb]/5 transition-all duration-300"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold bg-[#20a6eb]/10 text-[#20a6eb] border border-[#20a6eb]/20 px-2 py-0.5 rounded">
                          {job.department}
                        </span>
                      </div>
                      <h3 className="font-heading font-bold text-lg md:text-xl text-foreground group-hover:text-[#20a6eb] transition-colors">{job.title}</h3>
                      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[#20a6eb]" /> {job.location}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#20a6eb]" /> {job.type}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#20a6eb] group-hover:translate-x-1.5 transition-transform">
                      View details <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Core Values / Work Culture */}
            <div className="border-t border-border pt-12">
              <div className="text-center mb-8">
                <h2 className="font-heading font-black text-2xl text-foreground">Why Travel Radar?</h2>
                <p className="text-sm text-muted-foreground mt-1.5">Our culture is built around flexibility, innovation, and passion for aviation.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-card/20 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-6 space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-[#20a6eb]/10 flex items-center justify-center text-[#20a6eb] mb-2">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-foreground">Global Remote Autonomy</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">Work from anywhere. We value results over office hours and empower autonomy.</p>
                </div>
                <div className="bg-card/20 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-6 space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-[#20a6eb]/10 flex items-center justify-center text-[#20a6eb] mb-2">
                    <Building className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-foreground">Industry Connections</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">Direct exposure to global aviation executives, route launches, and media events.</p>
                </div>
                <div className="bg-card/20 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-6 space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-[#20a6eb]/10 flex items-center justify-center text-[#20a6eb] mb-2">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-foreground">Professional Growth</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">Sponsorship for journalism credentials, training seminars, and tech upgrades.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />

      {/* ========================================================
         APPLICATION MODAL
         ======================================================== */}
      {showApplyModal && selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div>
                <h3 className="font-heading font-bold text-lg text-foreground">Apply for {selectedJob.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{selectedJob.department} · {selectedJob.location}</p>
              </div>
              <button 
                onClick={resetForm}
                className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isSubmitted ? (
              <div className="p-10 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto mb-2 animate-bounce">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-heading font-black text-2xl text-foreground">Application Received!</h4>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                  Thank you for applying to Travel Radar, <strong>{applicantName}</strong>! Our talent acquisition team will review your application and resume shortly.
                </p>
                <button 
                  onClick={resetForm}
                  className="px-6 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl text-sm hover:opacity-90 transition-opacity mt-4"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1.5">Full Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Jane Doe" 
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1.5">Email Address *</label>
                    <input 
                      type="email" 
                      required 
                      value={applicantEmail}
                      onChange={(e) => setApplicantEmail(e.target.value)}
                      placeholder="jane@example.com" 
                      className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1.5">Phone Number</label>
                    <input 
                      type="tel" 
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000" 
                      className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1.5">Resume (PDF, Word) *</label>
                  <div className="border border-dashed border-border rounded-xl p-6 text-center hover:bg-muted/20 transition-all relative">
                    <input 
                      type="file" 
                      required 
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setResumeFile(file);
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <Upload className="w-5 h-5 mx-auto text-muted-foreground mb-2" />
                    {resumeFile ? (
                      <span className="text-sm font-semibold text-primary">{resumeFile.name}</span>
                    ) : (
                      <>
                        <span className="text-xs font-semibold text-foreground block">Click to upload resume file</span>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">Accepts PDF, DOCX up to 5MB</span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1.5">Cover Letter</label>
                  <textarea 
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    rows={4} 
                    placeholder="Tell us why you are a great fit for this role..." 
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground resize-none"
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={applyMutation.isPending}
                  className="w-full py-3 bg-primary text-primary-foreground font-bold rounded-xl text-sm hover:opacity-90 disabled:opacity-50 transition-opacity shadow-md shadow-primary/10 mt-6"
                >
                  {applyMutation.isPending ? "Submitting Application..." : "Submit Application"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Careers;

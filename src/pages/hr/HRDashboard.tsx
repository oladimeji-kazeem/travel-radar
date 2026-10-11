import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Eye, 
  FileText, 
  Check, 
  X,
  Building,
  CheckCircle,
  FileCheck
} from "lucide-react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const HRDashboard = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"jobs" | "applications">("jobs");
  
  // Job Editor States
  const [editingJob, setEditingJob] = useState<any>(null);
  const [showJobModal, setShowJobModal] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDept, setJobDept] = useState("");
  const [jobLoc, setJobLoc] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [jobDesc, setJobDesc] = useState("");
  const [jobReqs, setJobReqs] = useState("");
  const [jobBenefits, setJobBenefits] = useState("");
  const [jobIsActive, setJobIsActive] = useState(true);

  // Application Review States
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [showLetterModal, setShowLetterModal] = useState(false);

  // 1. Fetch Job Listings
  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ["hr-jobs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  // 2. Fetch Candidates
  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: ["hr-applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("job_applications")
        .select(`
          *,
          jobs (
            title,
            department
          )
        `)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  // 3. Save / Update Job Listing
  const saveJobMutation = useMutation({
    mutationFn: async () => {
      if (!jobTitle.trim() || !jobDept.trim() || !jobLoc.trim()) {
        throw new Error("Job Title, Department, and Location are required.");
      }

      const jobData = {
        title: jobTitle,
        department: jobDept,
        location: jobLoc,
        type: jobType,
        description: jobDesc,
        requirements: jobReqs,
        benefits: jobBenefits,
        is_active: jobIsActive
      };

      if (editingJob) {
        const { error } = await supabase
          .from("jobs")
          .update(jobData)
          .eq("id", editingJob.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("jobs")
          .insert(jobData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-jobs"] });
      toast.success(editingJob ? "Job posting updated!" : "Job posting created!");
      closeJobModal();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to save job posting.");
    }
  });

  // 4. Delete Job Listing
  const deleteJobMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from("jobs")
        .delete()
        .eq("id", jobId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-jobs"] });
      toast.success("Job posting deleted.");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to delete job posting.");
    }
  });

  // 5. Update Application Status
  const updateAppStatusMutation = useMutation({
    mutationFn: async ({ appId, status }: { appId: string, status: string }) => {
      const { error } = await supabase
        .from("job_applications")
        .update({ status })
        .eq("id", appId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-applications"] });
      toast.success("Candidate application status updated.");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update status.");
    }
  });

  // Quill config modules
  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, false] }],
      ['bold', 'italic', 'underline', 'strike', 'blockquote'],
      [{'list': 'ordered'}, {'list': 'bullet'}],
      ['link', 'clean']
    ],
  }), []);

  const openJobModal = (job: any = null) => {
    if (job) {
      setEditingJob(job);
      setJobTitle(job.title);
      setJobDept(job.department);
      setJobLoc(job.location);
      setJobType(job.type);
      setJobDesc(job.description);
      setJobReqs(job.requirements || "");
      setJobBenefits(job.benefits || "");
      setJobIsActive(job.is_active);
    } else {
      setEditingJob(null);
      setJobTitle("");
      setJobDept("");
      setJobLoc("");
      setJobType("Full-time");
      setJobDesc("");
      setJobReqs("");
      setJobBenefits("");
      setJobIsActive(true);
    }
    setShowJobModal(true);
  };

  const closeJobModal = () => {
    setShowJobModal(false);
    setEditingJob(null);
  };

  // Stats calculation
  const stats = useMemo(() => {
    const totalJobs = jobs?.length || 0;
    const activeJobs = jobs?.filter(j => j.is_active).length || 0;
    const totalApps = applications?.length || 0;
    const newApps = applications?.filter(a => a.status === "new").length || 0;
    return { totalJobs, activeJobs, totalApps, newApps };
  }, [jobs, applications]);

  return (
    <div className="min-h-screen relative flex flex-col">
      <FirebaseBackground />
      <Navbar />

      <main className="flex-1 container py-8 max-w-6xl space-y-8">
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading font-black text-3xl md:text-4xl text-foreground">HR Recruitment Portal</h1>
            <p className="text-muted-foreground text-sm">Manage dynamic job listings and review candidate applications.</p>
          </div>
          {activeTab === "jobs" && (
            <button
              onClick={() => openJobModal()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-opacity shadow-md shadow-primary/20"
            >
              <Plus className="w-5 h-5" /> Add Job Opening
            </button>
          )}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card/30 border border-border border-t-2 border-t-[#20a6eb] p-4 rounded-2xl flex items-center gap-3">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-500">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Openings</p>
              <h3 className="text-xl font-bold text-foreground">{stats.totalJobs}</h3>
            </div>
          </div>
          <div className="bg-card/30 border border-border border-t-2 border-t-[#20a6eb] p-4 rounded-2xl flex items-center gap-3">
            <div className="p-3 rounded-xl bg-green-500/10 text-green-500">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Active Listings</p>
              <h3 className="text-xl font-bold text-foreground">{stats.activeJobs}</h3>
            </div>
          </div>
          <div className="bg-card/30 border border-border border-t-2 border-t-[#20a6eb] p-4 rounded-2xl flex items-center gap-3">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Applicants</p>
              <h3 className="text-xl font-bold text-foreground">{stats.totalApps}</h3>
            </div>
          </div>
          <div className="bg-card/30 border border-border border-t-2 border-t-[#20a6eb] p-4 rounded-2xl flex items-center gap-3">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Pending Review</p>
              <h3 className="text-xl font-bold text-foreground">{stats.newApps}</h3>
            </div>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-border">
          <button
            onClick={() => setActiveTab("jobs")}
            className={`px-6 py-3 font-semibold text-sm transition-all border-b-2 -mb-[2px] ${
              activeTab === "jobs" 
                ? "border-primary text-foreground" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Manage Job Openings
          </button>
          <button
            onClick={() => setActiveTab("applications")}
            className={`px-6 py-3 font-semibold text-sm transition-all border-b-2 -mb-[2px] ${
              activeTab === "applications" 
                ? "border-primary text-foreground" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Candidate Applications ({stats.totalApps})
          </button>
        </div>

        {/* ========================================================
           TAB CONTENT: JOB OPENINGS
           ======================================================== */}
        {activeTab === "jobs" && (
          <div className="bg-card/20 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl overflow-hidden shadow-sm">
            {jobsLoading ? (
              <div className="text-center py-12 text-muted-foreground">Loading job postings...</div>
            ) : !jobs || jobs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground space-y-2">
                <Briefcase className="w-8 h-8 mx-auto opacity-50" />
                <p>No job postings found. Click "Add Job Opening" to get started.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-4">Title</th>
                      <th className="p-4">Department</th>
                      <th className="p-4">Location</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-muted/10 transition-colors">
                        <td className="p-4 font-bold text-foreground">{job.title}</td>
                        <td className="p-4">{job.department}</td>
                        <td className="p-4">{job.location}</td>
                        <td className="p-4">{job.type}</td>
                        <td className="p-4">
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${
                            job.is_active 
                              ? "bg-green-500/10 text-green-500 border border-green-500/20" 
                              : "bg-muted text-muted-foreground border border-border"
                          }`}>
                            {job.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openJobModal(job)}
                              className="p-1.5 bg-muted/50 border border-border rounded-lg text-muted-foreground hover:text-primary transition-colors"
                              title="Edit Job"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                if(confirm("Are you sure you want to delete this job posting? All corresponding applications will be deleted.")) {
                                  deleteJobMutation.mutate(job.id);
                                }
                              }}
                              className="p-1.5 bg-muted/50 border border-border rounded-lg text-muted-foreground hover:text-red-500 transition-colors"
                              title="Delete Job"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
           TAB CONTENT: CANDIDATE APPLICATIONS
           ======================================================== */}
        {activeTab === "applications" && (
          <div className="bg-card/20 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl overflow-hidden shadow-sm">
            {appsLoading ? (
              <div className="text-center py-12 text-muted-foreground">Loading applications...</div>
            ) : !applications || applications.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground space-y-2">
                <Users className="w-8 h-8 mx-auto opacity-50" />
                <p>No candidate applications submitted yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-4">Candidate</th>
                      <th className="p-4">Role Applied</th>
                      <th className="p-4">Applied Date</th>
                      <th className="p-4">Review Files</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {applications.map((app) => (
                      <tr key={app.id} className="hover:bg-muted/10 transition-colors">
                        <td className="p-4">
                          <div className="font-bold text-foreground">{app.full_name}</div>
                          <div className="text-xs text-muted-foreground">{app.email}</div>
                          {app.phone && <div className="text-[10px] text-muted-foreground/80">{app.phone}</div>}
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-foreground">{app.jobs?.title || "Unknown Job"}</div>
                          <div className="text-xs text-muted-foreground">{app.jobs?.department}</div>
                        </td>
                        <td className="p-4 text-xs text-muted-foreground">
                          {new Date(app.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <a
                              href={app.resume_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" /> Resume
                            </a>
                            {app.cover_letter && (
                              <button
                                onClick={() => {
                                  setSelectedApp(app);
                                  setShowLetterModal(true);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
                              >
                                <Eye className="w-3.5 h-3.5" /> Cover Letter
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold uppercase ${
                            app.status === "new" ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                            app.status === "reviewing" ? "bg-blue-500/10 text-blue-500 border border-blue-500/20" :
                            app.status === "accepted" ? "bg-green-500/10 text-green-500 border border-green-500/20" :
                            "bg-red-500/10 text-red-500 border border-red-500/20"
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <select
                            value={app.status}
                            onChange={(e) => updateAppStatusMutation.mutate({ appId: app.id, status: e.target.value })}
                            className="bg-card border border-border rounded-lg text-xs font-medium px-2 py-1 outline-none focus:ring-1 focus:ring-primary/40 text-foreground cursor-pointer"
                          >
                            <option value="new">Mark New</option>
                            <option value="reviewing">Mark Reviewing</option>
                            <option value="accepted">Mark Accepted</option>
                            <option value="rejected">Mark Rejected</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />

      {/* ========================================================
         JOB EDITOR MODAL
         ======================================================== */}
      {showJobModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-heading font-bold text-lg text-foreground">
                {editingJob ? `Edit Job Posting: ${editingJob.title}` : "Create New Job Opening"}
              </h3>
              <button 
                onClick={closeJobModal}
                className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form 
              onSubmit={(e) => {
                e.preventDefault();
                saveJobMutation.mutate();
              }}
              className="flex-1 overflow-y-auto p-6 space-y-6"
            >
              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">Job Title *</label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Lead Travel Reporter"
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">Department *</label>
                  <input
                    type="text"
                    required
                    value={jobDept}
                    onChange={(e) => setJobDept(e.target.value)}
                    placeholder="e.g. Editorial, Engineering, Marketing"
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={jobLoc}
                    onChange={(e) => setJobLoc(e.target.value)}
                    placeholder="e.g. London, UK (Hybrid) or Remote"
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">Job Type *</label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground cursor-pointer"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              {/* Description Rich Text Editor */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground block">Job Description *</label>
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <ReactQuill
                    theme="snow"
                    value={jobDesc}
                    onChange={setJobDesc}
                    modules={modules}
                    className="h-44 bg-card text-foreground"
                  />
                </div>
              </div>

              {/* Requirements Rich Text Editor */}
              <div className="space-y-1.5 pt-8">
                <label className="text-xs font-bold uppercase text-muted-foreground block">Requirements & Qualifications</label>
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <ReactQuill
                    theme="snow"
                    value={jobReqs}
                    onChange={setJobReqs}
                    modules={modules}
                    className="h-44 bg-card text-foreground"
                  />
                </div>
              </div>

              {/* Benefits Rich Text Editor */}
              <div className="space-y-1.5 pt-8">
                <label className="text-xs font-bold uppercase text-muted-foreground block">Benefits & Perks</label>
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <ReactQuill
                    theme="snow"
                    value={jobBenefits}
                    onChange={setJobBenefits}
                    modules={modules}
                    className="h-44 bg-card text-foreground"
                  />
                </div>
              </div>

              {/* Active Toggle & Submit */}
              <div className="pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isActiveToggle"
                    checked={jobIsActive}
                    onChange={(e) => setJobIsActive(e.target.checked)}
                    className="w-5 h-5 rounded border border-border accent-primary cursor-pointer"
                  />
                  <label htmlFor="isActiveToggle" className="text-sm font-semibold text-foreground cursor-pointer select-none">
                    Publish immediately (Active & visible on Careers page)
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={saveJobMutation.isPending}
                  className="px-8 py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md shadow-primary/20 text-center"
                >
                  {saveJobMutation.isPending ? "Saving Posting..." : "Save Job Opening"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
         COVER LETTER MODAL
         ======================================================== */}
      {showLetterModal && selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div>
                <h3 className="font-heading font-bold text-lg text-foreground">Cover Letter</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{selectedApp.full_name} for {selectedApp.jobs?.title}</p>
              </div>
              <button 
                onClick={() => {
                  setShowLetterModal(false);
                  setSelectedApp(null);
                }}
                className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto">
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{selectedApp.cover_letter}</p>
            </div>
            <div className="p-4 border-t border-border flex justify-end">
              <button
                onClick={() => {
                  setShowLetterModal(false);
                  setSelectedApp(null);
                }}
                className="px-5 py-2 bg-muted text-foreground font-semibold rounded-xl text-sm hover:opacity-90 transition-opacity"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRDashboard;

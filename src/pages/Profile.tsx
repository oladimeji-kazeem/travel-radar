import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User, Mail, Shield, Camera, Save, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FirebaseBackground from "@/components/FirebaseBackground";

const Profile = () => {
  const { user, roles } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("display_name, avatar_url")
          .eq("user_id", user.id)
          .single();

        if (error && error.code !== "PGRST116") throw error; // Ignore not found
        
        if (data) {
          setDisplayName(data.display_name || "");
          setAvatarUrl(data.avatar_url);
        }
      } catch (err: any) {
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    
    try {
      const updates = {
        user_id: user.id,
        display_name: displayName,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("profiles").upsert(updates);
      if (error) throw error;
      
      toast.success("Profile updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error("You must select an image to upload.");
      }

      const file = event.target.files[0];
      const fileExt = file.name.split(".").pop();
      const filePath = `${user?.id}-${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file);

      if (uploadError) {
        // Fallback to article-images if avatars bucket doesn't exist
        if (uploadError.message.includes("Bucket not found")) {
            const { error: fallbackError } = await supabase.storage
            .from("article-images")
            .upload(filePath, file);
            if (fallbackError) throw fallbackError;
            
            const { data } = supabase.storage.from("article-images").getPublicUrl(filePath);
            setAvatarUrl(data.publicUrl);
            toast.success("Avatar uploaded! (using fallback bucket)");
        } else {
            throw uploadError;
        }
      } else {
        const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
        setAvatarUrl(data.publicUrl);
        toast.success("Avatar uploaded!");
      }
    } catch (error: any) {
      toast.error(error.message || "Error uploading image");
    } finally {
      setUploading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen relative flex flex-col">
      <FirebaseBackground />
      <Navbar />
      
      <main className="flex-1 container py-12 max-w-2xl mx-auto">
        <div className="bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] shadow-sm overflow-hidden">
          {/* Header Banner */}
          <div className="h-32 bg-gradient-to-r from-primary/20 to-primary/5 w-full relative"></div>
          
          <div className="px-8 pb-8">
            {/* Avatar Section */}
            <div className="relative -mt-16 mb-6 flex justify-between items-end">
              <div className="relative group">
                <div className="w-32 h-32 rounded-full border-4 border-card bg-muted overflow-hidden flex items-center justify-center">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-12 h-12 text-muted-foreground" />
                  )}
                </div>
                <button 
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute bottom-0 right-0 p-2.5 bg-primary text-primary-foreground rounded-full shadow-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                  title="Change avatar"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={uploadAvatar}
                />
              </div>
              
              <div className="flex flex-col items-end">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  {roles.length > 0 ? roles.join(", ").replace(/_/g, " ") : "Reader"}
                </span>
              </div>
            </div>

            {loading ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Email Address</label>
                    <div className="flex items-center px-4 py-3 bg-muted/50 border border-border rounded-xl">
                      <Mail className="w-4 h-4 text-muted-foreground mr-3 shrink-0" />
                      <input 
                        type="email" 
                        value={user.email || ""} 
                        disabled 
                        className="bg-transparent border-none text-sm text-foreground w-full outline-none disabled:opacity-70" 
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5">Email cannot be changed.</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Display Name</label>
                    <div className="flex items-center px-4 py-3 bg-background border border-border rounded-xl focus-within:ring-2 focus-within:ring-primary/30 transition-shadow">
                      <User className="w-4 h-4 text-muted-foreground mr-3 shrink-0" />
                      <input 
                        type="text" 
                        value={displayName} 
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="bg-transparent border-none text-sm text-foreground w-full outline-none" 
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center w-full sm:w-auto px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 gap-2"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Profile;

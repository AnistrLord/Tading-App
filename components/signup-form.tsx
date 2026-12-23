"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Landmark,
  Mail,
  Phone,
  Upload,
  User,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import {
  KYC_DOC_ACCEPT,
  KYC_DOC_MIME_TYPES,
  PHOTO_ACCEPT,
  PHOTO_MIME_TYPES,
  validateImageFile,
} from "@/lib/image-file";
import { compressImage } from "@/lib/compress-image";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const genderOptions = ["Male", "Female", "Other"];
const maritalStatusOptions = ["Married", "Unmarried"];
const employmentTypeOptions = ["Business", "Self Employed", "Job"];
const taxPayerOptions = ["Yes", "No"];

// Stay under Vercel's ~4.5MB request body limit, leaving room for form fields.
const MAX_UPLOAD_TOTAL_BYTES = 4 * 1024 * 1024;

const initialFormData = {
  fullName: "",
  email: "",
  mobile: "",
  password: "",
  gender: "",
  maritalStatus: "",
  monthlyIncome: "",
  employmentType: "",
  taxPayer: "",
  dob: "",
  address: "",
  aadhaar: "",
  pan: "",
  bankName: "",
  accountNumber: "",
  ifsc: "",
};

export function SignupForm() {
  const [formData, setFormData] = useState(initialFormData);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { refresh } = useAuth();

  useEffect(() => {
    return () => {
      if (selfiePreview) URL.revokeObjectURL(selfiePreview);
    };
  }, [selfiePreview]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const onFile = (key: string, label: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      validateImageFile(file, KYC_DOC_MIME_TYPES, label);
      setError(null);
      setFiles((prev) => ({ ...prev, [key]: file }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid document");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (
      !formData.gender ||
      !formData.maritalStatus ||
      !formData.monthlyIncome.trim() ||
      !formData.employmentType ||
      !formData.taxPayer
    ) {
      setError("Please complete gender, marital status, monthly income, occupation, and tax details.");
      setLoading(false);
      return;
    }

    if (!files.aadhaarFront || !files.aadhaarBack || !files.panCard || !selfieFile) {
      setError("Please upload Aadhaar front, Aadhaar back, PAN card, and a selfie.");
      setLoading(false);
      return;
    }

    try {
      validateImageFile(files.aadhaarFront, KYC_DOC_MIME_TYPES, "Aadhaar front");
      validateImageFile(files.aadhaarBack, KYC_DOC_MIME_TYPES, "Aadhaar back");
      validateImageFile(files.panCard, KYC_DOC_MIME_TYPES, "PAN card");
      validateImageFile(selfieFile, PHOTO_MIME_TYPES, "Selfie");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid document");
      setLoading(false);
      return;
    }

    try {
      const [aadhaarFront, aadhaarBack, panCard, selfie] = await Promise.all([
        compressImage(files.aadhaarFront),
        compressImage(files.aadhaarBack),
        compressImage(files.panCard),
        compressImage(selfieFile),
      ]);

      const totalBytes =
        aadhaarFront.size + aadhaarBack.size + panCard.size + selfie.size;
      if (totalBytes > MAX_UPLOAD_TOTAL_BYTES) {
        setError(
          "Your documents are too large to upload together (max 4MB in total). Please upload photos instead of large PDFs, or use smaller files."
        );
        return;
      }

      const body = new FormData();
      for (const [key, value] of Object.entries(formData)) {
        body.append(key, value);
      }
      body.append("aadhaarFront", aadhaarFront);
      body.append("aadhaarBack", aadhaarBack);
      body.append("panCard", panCard);
      body.append("selfie", selfie);

      const res = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        body,
      });

      if (res.status === 413) {
        setError("Your documents are too large to upload. Please use smaller files.");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      await refresh();
      if (data.user?.status === "pending") {
        router.push("/app/pending");
      } else {
        router.push("/app/dashboard");
      }
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="signup-form" onSubmit={handleSubmit}>
      {/* Basic Details */}
      <fieldset className="signup-section">
        <legend className="signup-section-title">Basic Details</legend>
        <div className="signup-grid">
          <div className="signup-field">
            <Label htmlFor="fullName">Full Name</Label>
            <div className="signup-input-wrap">
              <User size={15} className="signup-input-icon" />
              <Input
                id="fullName"
                name="fullName"
                placeholder="Enter full name"
                autoComplete="name"
                required
                value={formData.fullName}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="email">Email</Label>
            <div className="signup-input-wrap">
              <Mail size={15} className="signup-input-icon" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="Enter email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="mobile">Mobile</Label>
            <div className="signup-input-wrap">
              <Phone size={15} className="signup-input-icon" />
              <Input
                id="mobile"
                name="mobile"
                type="tel"
                placeholder="Enter mobile number"
                autoComplete="tel"
                required
                value={formData.mobile}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="password">Set Password</Label>
            <div className="signup-input-wrap">
              <Input
                id="password"
                name="password"
                type="text"
                placeholder="Create a password"
                autoComplete="new-password"
                required
                value={formData.password}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </fieldset>

      {/* Profile */}
      <fieldset className="signup-section">
        <legend className="signup-section-title">Profile</legend>
        <div className="signup-stack">
          <div className="signup-field">
            <Label htmlFor="gender">Gender</Label>
            <Select
              name="gender"
              value={formData.gender || undefined}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, gender: value ?? "" }))
              }
            >
              <SelectTrigger id="gender" className="signup-select">
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                {genderOptions.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="signup-field">
            <Label htmlFor="maritalStatus">Married / Unmarried</Label>
            <Select
              name="maritalStatus"
              value={formData.maritalStatus || undefined}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, maritalStatus: value ?? "" }))
              }
            >
              <SelectTrigger id="maritalStatus" className="signup-select">
                <SelectValue placeholder="Select married or unmarried" />
              </SelectTrigger>
              <SelectContent>
                {maritalStatusOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="signup-field">
            <Label htmlFor="monthlyIncome">Monthly Income</Label>
            <div className="signup-input-wrap signup-input-plain">
              <Input
                id="monthlyIncome"
                name="monthlyIncome"
                inputMode="numeric"
                placeholder="Enter monthly income"
                required
                value={formData.monthlyIncome}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="employmentType">Business / Self Employed / Job</Label>
            <Select
              name="employmentType"
              value={formData.employmentType || undefined}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, employmentType: value ?? "" }))
              }
            >
              <SelectTrigger id="employmentType" className="signup-select">
                <SelectValue placeholder="Select occupation" />
              </SelectTrigger>
              <SelectContent>
                {employmentTypeOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="signup-field">
            <Label htmlFor="taxPayer">Do you pay tax?</Label>
            <Select
              name="taxPayer"
              value={formData.taxPayer || undefined}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, taxPayer: value ?? "" }))
              }
            >
              <SelectTrigger id="taxPayer" className="signup-select">
                <SelectValue placeholder="Yes or No" />
              </SelectTrigger>
              <SelectContent>
                {taxPayerOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="signup-grid">
          <div className="signup-field">
            <Label htmlFor="dob">Date of Birth</Label>
            <div className="signup-input-wrap">
              <Input
                id="dob"
                name="dob"
                type="date"
                required
                value={formData.dob}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field signup-field-wide">
            <Label htmlFor="address">Address</Label>
            <div className="signup-input-wrap">
              <Input
                id="address"
                name="address"
                placeholder="Enter residential address"
                required
                value={formData.address}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="aadhaar">Aadhaar Number</Label>
            <div className="signup-input-wrap">
              <Input
                id="aadhaar"
                name="aadhaar"
                inputMode="numeric"
                placeholder="XXXX XXXX XXXX"
                required
                value={formData.aadhaar}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="pan">PAN Number</Label>
            <div className="signup-input-wrap">
              <Input
                id="pan"
                name="pan"
                placeholder="ABCDE1234F"
                required
                value={formData.pan}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </fieldset>

      {/* Bank Details */}
      <fieldset className="signup-section">
        <legend className="signup-section-title">Bank Details</legend>
        <div className="signup-grid">
          <div className="signup-field">
            <Label htmlFor="bankName">Bank Name</Label>
            <div className="signup-input-wrap">
              <Landmark size={15} className="signup-input-icon" />
              <Input
                id="bankName"
                name="bankName"
                placeholder="Enter bank name"
                required
                value={formData.bankName}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="accountNumber">Account Number</Label>
            <div className="signup-input-wrap">
              <Input
                id="accountNumber"
                name="accountNumber"
                inputMode="numeric"
                placeholder="Enter account number"
                required
                value={formData.accountNumber}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="signup-field">
            <Label htmlFor="ifsc">IFSC Code</Label>
            <div className="signup-input-wrap">
              <Input
                id="ifsc"
                name="ifsc"
                placeholder="e.g. SBIN0001234"
                required
                value={formData.ifsc}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </fieldset>

      {/* Documents */}
      <fieldset className="signup-section">
        <legend className="signup-section-title">Documents</legend>
        <div className="signup-grid">
          {[
            { key: "aadhaarFront", label: "Aadhaar Front" },
            { key: "aadhaarBack", label: "Aadhaar Back" },
            { key: "panCard", label: "PAN Card" },
          ].map((doc) => (
            <div className="signup-field" key={doc.key}>
              <Label htmlFor={doc.key}>{doc.label}</Label>
              <label className="signup-file">
                <Upload size={15} className="signup-file-icon" />
                <span className={files[doc.key] ? "signup-file-name" : ""}>
                  {files[doc.key]?.name ?? "No file chosen"}
                </span>
                <span className="signup-file-btn">Choose File</span>
                <input
                  id={doc.key}
                  name={doc.key}
                  type="file"
                  accept={KYC_DOC_ACCEPT}
                  className="sr-only"
                  onChange={onFile(doc.key, doc.label)}
                />
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      {/* Selfie */}
      <fieldset className="signup-section">
        <legend className="signup-section-title">Selfie</legend>
        <label className="signup-selfie">
          <input
            type="file"
            accept={PHOTO_ACCEPT}
            capture="user"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                validateImageFile(file, PHOTO_MIME_TYPES, "Selfie");
                setError(null);
                setSelfiePreview((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return URL.createObjectURL(file);
                });
                setSelfieFile(file);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Invalid selfie");
              }
            }}
          />
          {selfiePreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selfiePreview} alt="Captured selfie preview" className="signup-selfie-img" />
          ) : (
            <>
              <span className="signup-selfie-icon">
                <Camera size={22} />
              </span>
              <span>Tap to capture selfie</span>
            </>
          )}
        </label>
      </fieldset>

      {error && <p className="signup-error" role="alert">{error}</p>}

      <Button type="submit" className="signup-submit" size="lg" disabled={loading}>
        {loading ? "Submitting…" : "Submit"}
      </Button>
    </form>
  );
}

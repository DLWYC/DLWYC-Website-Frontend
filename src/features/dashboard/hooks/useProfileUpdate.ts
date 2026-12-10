import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/config/api";
import { toast } from "react-toastify";

export function useProfileImageUploader() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userImage: File) => {
      const formData = new FormData();
      formData.append("file", userImage);
      const res = await api.patch("/user/uploadProfileImage", formData);
      return res.data;
    },
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["authUser"] });
      toast.success(res?.message ?? "Profile Image Updated Successfully!");
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error?.error ||
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Profile Image Update failed. Please try again.";
      toast.error(msg);
    },
  });
}

interface BasicInformation {
  fullName: string;
  age: string | number;
  archdeaconry: string;
  parish: string;
  occupation: string;
  email: string;
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: BasicInformation) => {
      const payload = {
        fullName: formData.fullName,
        email: formData.email,
        age: Number(formData.age),
        archdeaconry: formData.archdeaconry,
        parish: formData.parish,
        profession: formData.occupation,
      };

      const res = await api.patch("/user/profile/update", payload);
      return res.data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["authUser"] });
      toast.success(data?.message || "Profile updated successfully!");
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "An error occurred while saving.";
      toast.error(msg);
    },
  });
}

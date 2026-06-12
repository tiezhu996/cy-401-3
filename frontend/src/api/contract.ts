import { http } from './http';
import type { Contract, ContractStage } from '@/types';
import type { PaymentMode } from '@/types/enums';

export interface ContractPayload {
  requirementId: string;
  freelancerId: string;
  totalAmount: number;
  paymentMode: PaymentMode;
  stages: Omit<ContractStage, 'completed' | 'deliverables' | 'acceptance' | 'submittedAt' | 'completedAt'>[];
}

export interface ReviewStagePayload {
  stageIndex: number;
  accepted: boolean;
  comment?: string;
}

export const contractApi = {
  list() {
    return http.get<unknown, Contract[]>('/contracts');
  },
  mine() {
    return http.get<unknown, Contract[]>('/contracts/mine');
  },
  detail(id: string) {
    return http.get<unknown, Contract>(`/contracts/${id}`);
  },
  create(payload: ContractPayload) {
    return http.post<unknown, Contract>('/contracts', payload);
  },
  sign(id: string) {
    return http.patch<unknown, Contract>(`/contracts/${id}/sign`);
  },
  complete(id: string) {
    return http.patch<unknown, Contract>(`/contracts/${id}/complete`);
  },
  uploadDeliverable(contractId: string, stageIndex: number, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return http.post<unknown, Contract>(
      `/contracts/${contractId}/stages/${stageIndex}/deliverables`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
  },
  submitStage(contractId: string, stageIndex: number) {
    return http.patch<unknown, Contract>(
      `/contracts/${contractId}/stages/${stageIndex}/submit`,
      { stageIndex }
    );
  },
  reviewStage(contractId: string, stageIndex: number, payload: ReviewStagePayload) {
    return http.patch<unknown, Contract>(
      `/contracts/${contractId}/stages/${stageIndex}/review`,
      payload
    );
  },
  getStageFiles(contractId: string, stageIndex: number) {
    return http.get<unknown, any[]>(
      `/contracts/${contractId}/stages/${stageIndex}/files`
    );
  }
};

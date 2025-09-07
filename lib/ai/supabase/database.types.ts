export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  cms: {
    Tables: {
      measure_codes: {
        Row: {
          cms_id: string | null;
          collection_period: string | null;
          created_at: string | null;
          is_active: boolean | null;
          measure_category: string;
          measure_code: string;
          measure_description: string | null;
          measure_name: string;
          resident_type: string | null;
          source_table: string | null;
          updated_at: string | null;
        };
        Insert: {
          cms_id?: string | null;
          collection_period?: string | null;
          created_at?: string | null;
          is_active?: boolean | null;
          measure_category: string;
          measure_code: string;
          measure_description?: string | null;
          measure_name: string;
          resident_type?: string | null;
          source_table?: string | null;
          updated_at?: string | null;
        };
        Update: {
          cms_id?: string | null;
          collection_period?: string | null;
          created_at?: string | null;
          is_active?: boolean | null;
          measure_category?: string;
          measure_code?: string;
          measure_description?: string | null;
          measure_name?: string;
          resident_type?: string | null;
          source_table?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      nh_covid_vax: {
        Row: {
          ccn: string;
          created_at: string | null;
          data_updated_date: string;
          percent_residents_up_to_date: number | null;
          percent_staff_up_to_date: number | null;
          processing_date: string | null;
          state: string | null;
        };
        Insert: {
          ccn: string;
          created_at?: string | null;
          data_updated_date: string;
          percent_residents_up_to_date?: number | null;
          percent_staff_up_to_date?: number | null;
          processing_date?: string | null;
          state?: string | null;
        };
        Update: {
          ccn?: string;
          created_at?: string | null;
          data_updated_date?: string;
          percent_residents_up_to_date?: number | null;
          percent_staff_up_to_date?: number | null;
          processing_date?: string | null;
          state?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_covid_vax_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_fire_safety_citations: {
        Row: {
          ccn: string | null;
          complaint_deficiency: boolean | null;
          correction_date: string | null;
          created_at: string | null;
          deficiency_category: string | null;
          deficiency_corrected: string | null;
          deficiency_description: string | null;
          deficiency_prefix: string | null;
          deficiency_tag_number: string | null;
          id: number;
          inspection_cycle: number | null;
          processing_date: string | null;
          scope_severity_code: string | null;
          standard_deficiency: boolean | null;
          survey_date: string | null;
          survey_type: string | null;
        };
        Insert: {
          ccn?: string | null;
          complaint_deficiency?: boolean | null;
          correction_date?: string | null;
          created_at?: string | null;
          deficiency_category?: string | null;
          deficiency_corrected?: string | null;
          deficiency_description?: string | null;
          deficiency_prefix?: string | null;
          deficiency_tag_number?: string | null;
          id?: number;
          inspection_cycle?: number | null;
          processing_date?: string | null;
          scope_severity_code?: string | null;
          standard_deficiency?: boolean | null;
          survey_date?: string | null;
          survey_type?: string | null;
        };
        Update: {
          ccn?: string | null;
          complaint_deficiency?: boolean | null;
          correction_date?: string | null;
          created_at?: string | null;
          deficiency_category?: string | null;
          deficiency_corrected?: string | null;
          deficiency_description?: string | null;
          deficiency_prefix?: string | null;
          deficiency_tag_number?: string | null;
          id?: number;
          inspection_cycle?: number | null;
          processing_date?: string | null;
          scope_severity_code?: string | null;
          standard_deficiency?: boolean | null;
          survey_date?: string | null;
          survey_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_fire_safety_citations_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_health_citations: {
        Row: {
          ccn: string | null;
          complaint_deficiency: boolean | null;
          correction_date: string | null;
          created_at: string | null;
          deficiency_category: string | null;
          deficiency_corrected: string | null;
          deficiency_description: string | null;
          deficiency_prefix: string | null;
          deficiency_tag_number: string | null;
          id: number;
          infection_control_deficiency: boolean | null;
          inspection_cycle: number | null;
          processing_date: string | null;
          scope_severity_code: string | null;
          standard_deficiency: boolean | null;
          survey_date: string | null;
          survey_type: string | null;
        };
        Insert: {
          ccn?: string | null;
          complaint_deficiency?: boolean | null;
          correction_date?: string | null;
          created_at?: string | null;
          deficiency_category?: string | null;
          deficiency_corrected?: string | null;
          deficiency_description?: string | null;
          deficiency_prefix?: string | null;
          deficiency_tag_number?: string | null;
          id?: number;
          infection_control_deficiency?: boolean | null;
          inspection_cycle?: number | null;
          processing_date?: string | null;
          scope_severity_code?: string | null;
          standard_deficiency?: boolean | null;
          survey_date?: string | null;
          survey_type?: string | null;
        };
        Update: {
          ccn?: string | null;
          complaint_deficiency?: boolean | null;
          correction_date?: string | null;
          created_at?: string | null;
          deficiency_category?: string | null;
          deficiency_corrected?: string | null;
          deficiency_description?: string | null;
          deficiency_prefix?: string | null;
          deficiency_tag_number?: string | null;
          id?: number;
          infection_control_deficiency?: boolean | null;
          inspection_cycle?: number | null;
          processing_date?: string | null;
          scope_severity_code?: string | null;
          standard_deficiency?: boolean | null;
          survey_date?: string | null;
          survey_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_health_citations_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_ownership: {
        Row: {
          association_date: string | null;
          ccn: string | null;
          created_at: string | null;
          id: number;
          owner_name: string | null;
          owner_type: string | null;
          ownership_percentage: string | null;
          processing_date: string | null;
          role_description: string | null;
        };
        Insert: {
          association_date?: string | null;
          ccn?: string | null;
          created_at?: string | null;
          id?: number;
          owner_name?: string | null;
          owner_type?: string | null;
          ownership_percentage?: string | null;
          processing_date?: string | null;
          role_description?: string | null;
        };
        Update: {
          association_date?: string | null;
          ccn?: string | null;
          created_at?: string | null;
          id?: number;
          owner_name?: string | null;
          owner_type?: string | null;
          ownership_percentage?: string | null;
          processing_date?: string | null;
          role_description?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_ownership_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_penalties: {
        Row: {
          ccn: string | null;
          created_at: string | null;
          fine_amount: number | null;
          id: number;
          payment_denial_days: number | null;
          payment_denial_start_date: string | null;
          penalty_date: string | null;
          penalty_type: string | null;
          processing_date: string | null;
        };
        Insert: {
          ccn?: string | null;
          created_at?: string | null;
          fine_amount?: number | null;
          id?: number;
          payment_denial_days?: number | null;
          payment_denial_start_date?: string | null;
          penalty_date?: string | null;
          penalty_type?: string | null;
          processing_date?: string | null;
        };
        Update: {
          ccn?: string | null;
          created_at?: string | null;
          fine_amount?: number | null;
          id?: number;
          payment_denial_days?: number | null;
          payment_denial_start_date?: string | null;
          penalty_date?: string | null;
          penalty_type?: string | null;
          processing_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_penalties_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_provider_info: {
        Row: {
          abuse_icon: boolean | null;
          affiliated_entity_id: string | null;
          affiliated_entity_name: string | null;
          automatic_sprinkler_systems_all_areas: string | null;
          average_number_of_residents_per_day: number | null;
          ccn: string;
          city_town: string | null;
          continuing_care_retirement_community: boolean | null;
          county_parish: string | null;
          created_at: string | null;
          date_first_approved: string | null;
          health_inspection_rating: number | null;
          latitude: number | null;
          legal_business_name: string | null;
          location_address: string | null;
          location_point: unknown | null;
          long_stay_qm_rating: number | null;
          longitude: number | null;
          number_of_administrators_who_left: number | null;
          number_of_certified_beds: number | null;
          number_of_citations_infection_control: number | null;
          number_of_facility_reported_incidents: number | null;
          number_of_fines: number | null;
          number_of_payment_denials: number | null;
          number_of_substantiated_complaints: number | null;
          overall_rating: number | null;
          ownership_type: string | null;
          processing_date: string | null;
          provider_address: string | null;
          provider_changed_ownership_last_12_months: boolean | null;
          provider_name: string;
          provider_resides_in_hospital: boolean | null;
          provider_ssa_county_code: string | null;
          provider_type: string | null;
          qm_rating: number | null;
          rating_cycle_1_health_deficiency_score: number | null;
          rating_cycle_1_standard_survey_date: string | null;
          rating_cycle_1_total_health_deficiencies: number | null;
          rating_cycle_2_health_deficiency_score: number | null;
          rating_cycle_2_standard_survey_date: string | null;
          rating_cycle_2_total_health_deficiencies: number | null;
          rating_cycle_3_health_deficiency_score: number | null;
          rating_cycle_3_standard_survey_date: string | null;
          rating_cycle_3_total_health_deficiencies: number | null;
          registered_nurse_hours_weekend_per_resident_day: number | null;
          registered_nurse_turnover: number | null;
          reported_licensed_hours_per_resident_day: number | null;
          reported_lpn_hours_per_resident_day: number | null;
          reported_nurse_aide_hours_per_resident_day: number | null;
          reported_physical_therapist_hours_per_resident_day: number | null;
          reported_rn_hours_per_resident_day: number | null;
          reported_total_nurse_hours_per_resident_day: number | null;
          short_stay_qm_rating: number | null;
          special_focus_status: string | null;
          staffing_rating: number | null;
          state: string | null;
          telephone_number: string | null;
          total_amount_of_fines_dollars: number | null;
          total_nurse_hours_weekend_per_resident_day: number | null;
          total_nursing_staff_turnover: number | null;
          updated_at: string | null;
          with_resident_and_family_council: string | null;
          zip_code: string | null;
        };
        Insert: {
          abuse_icon?: boolean | null;
          affiliated_entity_id?: string | null;
          affiliated_entity_name?: string | null;
          automatic_sprinkler_systems_all_areas?: string | null;
          average_number_of_residents_per_day?: number | null;
          ccn: string;
          city_town?: string | null;
          continuing_care_retirement_community?: boolean | null;
          county_parish?: string | null;
          created_at?: string | null;
          date_first_approved?: string | null;
          health_inspection_rating?: number | null;
          latitude?: number | null;
          legal_business_name?: string | null;
          location_address?: string | null;
          location_point?: unknown | null;
          long_stay_qm_rating?: number | null;
          longitude?: number | null;
          number_of_administrators_who_left?: number | null;
          number_of_certified_beds?: number | null;
          number_of_citations_infection_control?: number | null;
          number_of_facility_reported_incidents?: number | null;
          number_of_fines?: number | null;
          number_of_payment_denials?: number | null;
          number_of_substantiated_complaints?: number | null;
          overall_rating?: number | null;
          ownership_type?: string | null;
          processing_date?: string | null;
          provider_address?: string | null;
          provider_changed_ownership_last_12_months?: boolean | null;
          provider_name: string;
          provider_resides_in_hospital?: boolean | null;
          provider_ssa_county_code?: string | null;
          provider_type?: string | null;
          qm_rating?: number | null;
          rating_cycle_1_health_deficiency_score?: number | null;
          rating_cycle_1_standard_survey_date?: string | null;
          rating_cycle_1_total_health_deficiencies?: number | null;
          rating_cycle_2_health_deficiency_score?: number | null;
          rating_cycle_2_standard_survey_date?: string | null;
          rating_cycle_2_total_health_deficiencies?: number | null;
          rating_cycle_3_health_deficiency_score?: number | null;
          rating_cycle_3_standard_survey_date?: string | null;
          rating_cycle_3_total_health_deficiencies?: number | null;
          registered_nurse_hours_weekend_per_resident_day?: number | null;
          registered_nurse_turnover?: number | null;
          reported_licensed_hours_per_resident_day?: number | null;
          reported_lpn_hours_per_resident_day?: number | null;
          reported_nurse_aide_hours_per_resident_day?: number | null;
          reported_physical_therapist_hours_per_resident_day?: number | null;
          reported_rn_hours_per_resident_day?: number | null;
          reported_total_nurse_hours_per_resident_day?: number | null;
          short_stay_qm_rating?: number | null;
          special_focus_status?: string | null;
          staffing_rating?: number | null;
          state?: string | null;
          telephone_number?: string | null;
          total_amount_of_fines_dollars?: number | null;
          total_nurse_hours_weekend_per_resident_day?: number | null;
          total_nursing_staff_turnover?: number | null;
          updated_at?: string | null;
          with_resident_and_family_council?: string | null;
          zip_code?: string | null;
        };
        Update: {
          abuse_icon?: boolean | null;
          affiliated_entity_id?: string | null;
          affiliated_entity_name?: string | null;
          automatic_sprinkler_systems_all_areas?: string | null;
          average_number_of_residents_per_day?: number | null;
          ccn?: string;
          city_town?: string | null;
          continuing_care_retirement_community?: boolean | null;
          county_parish?: string | null;
          created_at?: string | null;
          date_first_approved?: string | null;
          health_inspection_rating?: number | null;
          latitude?: number | null;
          legal_business_name?: string | null;
          location_address?: string | null;
          location_point?: unknown | null;
          long_stay_qm_rating?: number | null;
          longitude?: number | null;
          number_of_administrators_who_left?: number | null;
          number_of_certified_beds?: number | null;
          number_of_citations_infection_control?: number | null;
          number_of_facility_reported_incidents?: number | null;
          number_of_fines?: number | null;
          number_of_payment_denials?: number | null;
          number_of_substantiated_complaints?: number | null;
          overall_rating?: number | null;
          ownership_type?: string | null;
          processing_date?: string | null;
          provider_address?: string | null;
          provider_changed_ownership_last_12_months?: boolean | null;
          provider_name?: string;
          provider_resides_in_hospital?: boolean | null;
          provider_ssa_county_code?: string | null;
          provider_type?: string | null;
          qm_rating?: number | null;
          rating_cycle_1_health_deficiency_score?: number | null;
          rating_cycle_1_standard_survey_date?: string | null;
          rating_cycle_1_total_health_deficiencies?: number | null;
          rating_cycle_2_health_deficiency_score?: number | null;
          rating_cycle_2_standard_survey_date?: string | null;
          rating_cycle_2_total_health_deficiencies?: number | null;
          rating_cycle_3_health_deficiency_score?: number | null;
          rating_cycle_3_standard_survey_date?: string | null;
          rating_cycle_3_total_health_deficiencies?: number | null;
          registered_nurse_hours_weekend_per_resident_day?: number | null;
          registered_nurse_turnover?: number | null;
          reported_licensed_hours_per_resident_day?: number | null;
          reported_lpn_hours_per_resident_day?: number | null;
          reported_nurse_aide_hours_per_resident_day?: number | null;
          reported_physical_therapist_hours_per_resident_day?: number | null;
          reported_rn_hours_per_resident_day?: number | null;
          reported_total_nurse_hours_per_resident_day?: number | null;
          short_stay_qm_rating?: number | null;
          special_focus_status?: string | null;
          staffing_rating?: number | null;
          state?: string | null;
          telephone_number?: string | null;
          total_amount_of_fines_dollars?: number | null;
          total_nurse_hours_weekend_per_resident_day?: number | null;
          total_nursing_staff_turnover?: number | null;
          updated_at?: string | null;
          with_resident_and_family_council?: string | null;
          zip_code?: string | null;
        };
        Relationships: [];
      };
      nh_quality_msr_claims: {
        Row: {
          adjusted_score: number | null;
          ccn: string;
          created_at: string | null;
          expected_score: number | null;
          footnote: string | null;
          measure_code: string;
          measure_description: string | null;
          measure_period: string | null;
          observed_score: number | null;
          processing_date: string | null;
          resident_type: string | null;
          used_in_quality_rating: boolean | null;
        };
        Insert: {
          adjusted_score?: number | null;
          ccn: string;
          created_at?: string | null;
          expected_score?: number | null;
          footnote?: string | null;
          measure_code: string;
          measure_description?: string | null;
          measure_period?: string | null;
          observed_score?: number | null;
          processing_date?: string | null;
          resident_type?: string | null;
          used_in_quality_rating?: boolean | null;
        };
        Update: {
          adjusted_score?: number | null;
          ccn?: string;
          created_at?: string | null;
          expected_score?: number | null;
          footnote?: string | null;
          measure_code?: string;
          measure_description?: string | null;
          measure_period?: string | null;
          observed_score?: number | null;
          processing_date?: string | null;
          resident_type?: string | null;
          used_in_quality_rating?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_quality_msr_claims_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_quality_msr_mds: {
        Row: {
          ccn: string;
          created_at: string | null;
          four_quarter_average_score: number | null;
          four_quarter_footnote: string | null;
          measure_code: string;
          measure_description: string | null;
          measure_period: string | null;
          processing_date: string | null;
          q1_footnote: string | null;
          q1_measure_score: number | null;
          q2_footnote: string | null;
          q2_measure_score: number | null;
          q3_footnote: string | null;
          q3_measure_score: number | null;
          q4_footnote: string | null;
          q4_measure_score: number | null;
          resident_type: string | null;
          used_in_quality_rating: boolean | null;
        };
        Insert: {
          ccn: string;
          created_at?: string | null;
          four_quarter_average_score?: number | null;
          four_quarter_footnote?: string | null;
          measure_code: string;
          measure_description?: string | null;
          measure_period?: string | null;
          processing_date?: string | null;
          q1_footnote?: string | null;
          q1_measure_score?: number | null;
          q2_footnote?: string | null;
          q2_measure_score?: number | null;
          q3_footnote?: string | null;
          q3_measure_score?: number | null;
          q4_footnote?: string | null;
          q4_measure_score?: number | null;
          resident_type?: string | null;
          used_in_quality_rating?: boolean | null;
        };
        Update: {
          ccn?: string;
          created_at?: string | null;
          four_quarter_average_score?: number | null;
          four_quarter_footnote?: string | null;
          measure_code?: string;
          measure_description?: string | null;
          measure_period?: string | null;
          processing_date?: string | null;
          q1_footnote?: string | null;
          q1_measure_score?: number | null;
          q2_footnote?: string | null;
          q2_measure_score?: number | null;
          q3_footnote?: string | null;
          q3_measure_score?: number | null;
          q4_footnote?: string | null;
          q4_measure_score?: number | null;
          resident_type?: string | null;
          used_in_quality_rating?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_quality_msr_mds_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      nh_survey_summary: {
        Row: {
          ccn: string;
          count_administration_deficiencies: number | null;
          count_emergency_preparedness_deficiencies: number | null;
          count_environmental_deficiencies: number | null;
          count_infection_control_deficiencies: number | null;
          count_nutrition_dietary_deficiencies: number | null;
          count_pharmacy_deficiencies: number | null;
          count_quality_of_life_deficiencies: number | null;
          count_resident_assessment_deficiencies: number | null;
          count_resident_rights_deficiencies: number | null;
          created_at: string | null;
          fire_safety_survey_date: string | null;
          health_survey_date: string | null;
          inspection_cycle: number;
          processing_date: string | null;
          total_fire_safety_deficiencies: number | null;
          total_health_deficiencies: number | null;
        };
        Insert: {
          ccn: string;
          count_administration_deficiencies?: number | null;
          count_emergency_preparedness_deficiencies?: number | null;
          count_environmental_deficiencies?: number | null;
          count_infection_control_deficiencies?: number | null;
          count_nutrition_dietary_deficiencies?: number | null;
          count_pharmacy_deficiencies?: number | null;
          count_quality_of_life_deficiencies?: number | null;
          count_resident_assessment_deficiencies?: number | null;
          count_resident_rights_deficiencies?: number | null;
          created_at?: string | null;
          fire_safety_survey_date?: string | null;
          health_survey_date?: string | null;
          inspection_cycle: number;
          processing_date?: string | null;
          total_fire_safety_deficiencies?: number | null;
          total_health_deficiencies?: number | null;
        };
        Update: {
          ccn?: string;
          count_administration_deficiencies?: number | null;
          count_emergency_preparedness_deficiencies?: number | null;
          count_environmental_deficiencies?: number | null;
          count_infection_control_deficiencies?: number | null;
          count_nutrition_dietary_deficiencies?: number | null;
          count_pharmacy_deficiencies?: number | null;
          count_quality_of_life_deficiencies?: number | null;
          count_resident_assessment_deficiencies?: number | null;
          count_resident_rights_deficiencies?: number | null;
          created_at?: string | null;
          fire_safety_survey_date?: string | null;
          health_survey_date?: string | null;
          inspection_cycle?: number;
          processing_date?: string | null;
          total_fire_safety_deficiencies?: number | null;
          total_health_deficiencies?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "nh_survey_summary_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      snf_qrp_provider: {
        Row: {
          ccn: string;
          created_at: string | null;
          end_date: string | null;
          footnote: string | null;
          measure_code: string;
          processing_date: string | null;
          score: string | null;
          start_date: string | null;
        };
        Insert: {
          ccn: string;
          created_at?: string | null;
          end_date?: string | null;
          footnote?: string | null;
          measure_code: string;
          processing_date?: string | null;
          score?: string | null;
          start_date?: string | null;
        };
        Update: {
          ccn?: string;
          created_at?: string | null;
          end_date?: string | null;
          footnote?: string | null;
          measure_code?: string;
          processing_date?: string | null;
          score?: string | null;
          start_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "snf_qrp_provider_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: false;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      snf_vbp_performance: {
        Row: {
          achievement_score: number | null;
          baseline_fy2019_readmission_rate: number | null;
          ccn: string;
          created_at: string | null;
          improvement_score: number | null;
          incentive_payment_multiplier: number | null;
          performance_fy2023_readmission_rate: number | null;
          performance_score: number | null;
          processing_date: string | null;
          snf_vbp_program_ranking: number | null;
        };
        Insert: {
          achievement_score?: number | null;
          baseline_fy2019_readmission_rate?: number | null;
          ccn: string;
          created_at?: string | null;
          improvement_score?: number | null;
          incentive_payment_multiplier?: number | null;
          performance_fy2023_readmission_rate?: number | null;
          performance_score?: number | null;
          processing_date?: string | null;
          snf_vbp_program_ranking?: number | null;
        };
        Update: {
          achievement_score?: number | null;
          baseline_fy2019_readmission_rate?: number | null;
          ccn?: string;
          created_at?: string | null;
          improvement_score?: number | null;
          incentive_payment_multiplier?: number | null;
          performance_fy2023_readmission_rate?: number | null;
          performance_score?: number | null;
          processing_date?: string | null;
          snf_vbp_program_ranking?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "snf_vbp_performance_ccn_fkey";
            columns: ["ccn"];
            isOneToOne: true;
            referencedRelation: "nh_provider_info";
            referencedColumns: ["ccn"];
          }
        ];
      };
      staging_covid_vax: {
        Row: {
          "CMS Certification Number (CCN)": string | null;
          "Date vaccination data last updated": string | null;
          "Percent of residents who are up-to-date on their vaccines":
            | string
            | null;
          "Percent of staff who are up-to-date on their vaccines":
            | string
            | null;
          State: string | null;
        };
        Insert: {
          "CMS Certification Number (CCN)"?: string | null;
          "Date vaccination data last updated"?: string | null;
          "Percent of residents who are up-to-date on their vaccines"?:
            | string
            | null;
          "Percent of staff who are up-to-date on their vaccines"?:
            | string
            | null;
          State?: string | null;
        };
        Update: {
          "CMS Certification Number (CCN)"?: string | null;
          "Date vaccination data last updated"?: string | null;
          "Percent of residents who are up-to-date on their vaccines"?:
            | string
            | null;
          "Percent of staff who are up-to-date on their vaccines"?:
            | string
            | null;
          State?: string | null;
        };
        Relationships: [];
      };
      staging_fire_safety_citations: {
        Row: {
          "Citation under IDR": string | null;
          "Citation under IIDR": string | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Complaint Deficiency": string | null;
          "Correction Date": string | null;
          "Deficiency Category": string | null;
          "Deficiency Corrected": string | null;
          "Deficiency Description": string | null;
          "Deficiency Prefix": string | null;
          "Deficiency Tag Number": string | null;
          "Infection Control Inspection Deficiency": string | null;
          "Inspection Cycle": string | null;
          Location: string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          "Scope Severity Code": string | null;
          "Standard Deficiency": string | null;
          State: string | null;
          "Survey Date": string | null;
          "Survey Type": string | null;
          "Tag Version": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Citation under IDR"?: string | null;
          "Citation under IIDR"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Complaint Deficiency"?: string | null;
          "Correction Date"?: string | null;
          "Deficiency Category"?: string | null;
          "Deficiency Corrected"?: string | null;
          "Deficiency Description"?: string | null;
          "Deficiency Prefix"?: string | null;
          "Deficiency Tag Number"?: string | null;
          "Infection Control Inspection Deficiency"?: string | null;
          "Inspection Cycle"?: string | null;
          Location?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Scope Severity Code"?: string | null;
          "Standard Deficiency"?: string | null;
          State?: string | null;
          "Survey Date"?: string | null;
          "Survey Type"?: string | null;
          "Tag Version"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Citation under IDR"?: string | null;
          "Citation under IIDR"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Complaint Deficiency"?: string | null;
          "Correction Date"?: string | null;
          "Deficiency Category"?: string | null;
          "Deficiency Corrected"?: string | null;
          "Deficiency Description"?: string | null;
          "Deficiency Prefix"?: string | null;
          "Deficiency Tag Number"?: string | null;
          "Infection Control Inspection Deficiency"?: string | null;
          "Inspection Cycle"?: string | null;
          Location?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Scope Severity Code"?: string | null;
          "Standard Deficiency"?: string | null;
          State?: string | null;
          "Survey Date"?: string | null;
          "Survey Type"?: string | null;
          "Tag Version"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_health_citations: {
        Row: {
          "Citation under IDR": string | null;
          "Citation under IIDR": string | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Complaint Deficiency": string | null;
          "Correction Date": string | null;
          "Deficiency Category": string | null;
          "Deficiency Corrected": string | null;
          "Deficiency Description": string | null;
          "Deficiency Prefix": string | null;
          "Deficiency Tag Number": string | null;
          "Infection Control Inspection Deficiency": string | null;
          "Inspection Cycle": string | null;
          Location: string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          "Scope Severity Code": string | null;
          "Standard Deficiency": string | null;
          State: string | null;
          "Survey Date": string | null;
          "Survey Type": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Citation under IDR"?: string | null;
          "Citation under IIDR"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Complaint Deficiency"?: string | null;
          "Correction Date"?: string | null;
          "Deficiency Category"?: string | null;
          "Deficiency Corrected"?: string | null;
          "Deficiency Description"?: string | null;
          "Deficiency Prefix"?: string | null;
          "Deficiency Tag Number"?: string | null;
          "Infection Control Inspection Deficiency"?: string | null;
          "Inspection Cycle"?: string | null;
          Location?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Scope Severity Code"?: string | null;
          "Standard Deficiency"?: string | null;
          State?: string | null;
          "Survey Date"?: string | null;
          "Survey Type"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Citation under IDR"?: string | null;
          "Citation under IIDR"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Complaint Deficiency"?: string | null;
          "Correction Date"?: string | null;
          "Deficiency Category"?: string | null;
          "Deficiency Corrected"?: string | null;
          "Deficiency Description"?: string | null;
          "Deficiency Prefix"?: string | null;
          "Deficiency Tag Number"?: string | null;
          "Infection Control Inspection Deficiency"?: string | null;
          "Inspection Cycle"?: string | null;
          Location?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Scope Severity Code"?: string | null;
          "Standard Deficiency"?: string | null;
          State?: string | null;
          "Survey Date"?: string | null;
          "Survey Type"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_ownership: {
        Row: {
          "Association Date": string | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          Location: string | null;
          "Owner Name": string | null;
          "Owner Type": string | null;
          "Ownership Percentage": string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          "Role played by Owner or Manager in Facility": string | null;
          State: string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Association Date"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          Location?: string | null;
          "Owner Name"?: string | null;
          "Owner Type"?: string | null;
          "Ownership Percentage"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Role played by Owner or Manager in Facility"?: string | null;
          State?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Association Date"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          Location?: string | null;
          "Owner Name"?: string | null;
          "Owner Type"?: string | null;
          "Ownership Percentage"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Role played by Owner or Manager in Facility"?: string | null;
          State?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_penalties: {
        Row: {
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Fine Amount": string | null;
          Location: string | null;
          "Payment Denial Length in Days": string | null;
          "Payment Denial Start Date": string | null;
          "Penalty Date": string | null;
          "Penalty Type": string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          State: string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Fine Amount"?: string | null;
          Location?: string | null;
          "Payment Denial Length in Days"?: string | null;
          "Payment Denial Start Date"?: string | null;
          "Penalty Date"?: string | null;
          "Penalty Type"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          State?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Fine Amount"?: string | null;
          Location?: string | null;
          "Payment Denial Length in Days"?: string | null;
          "Payment Denial Start Date"?: string | null;
          "Penalty Date"?: string | null;
          "Penalty Type"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          State?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_provider_info: {
        Row: {
          "Abuse Icon": string | null;
          "Adjusted LPN Staffing Hours per Resident per Day": string | null;
          "Adjusted Nurse Aide Staffing Hours per Resident per Day":
            | string
            | null;
          "Adjusted RN Staffing Hours per Resident per Day": string | null;
          "Adjusted Total Nurse Staffing Hours per Resident per Day":
            | string
            | null;
          "Adjusted Weekend Total Nurse Staffing Hours per Resident per Da":
            | string
            | null;
          "Administrator turnover footnote": string | null;
          "Affiliated Entity ID": string | null;
          "Affiliated Entity Name": string | null;
          "Automatic Sprinkler Systems in All Required Areas": string | null;
          "Average Number of Residents per Day": string | null;
          "Average Number of Residents per Day Footnote": string | null;
          "Case-Mix LPN Staffing Hours per Resident per Day": string | null;
          "Case-Mix Nurse Aide Staffing Hours per Resident per Day":
            | string
            | null;
          "Case-Mix RN Staffing Hours per Resident per Day": string | null;
          "Case-Mix Total Nurse Staffing Hours per Resident per Day":
            | string
            | null;
          "Case-Mix Weekend Total Nurse Staffing Hours per Resident per Da":
            | string
            | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Continuing Care Retirement Community": string | null;
          "County/Parish": string | null;
          "Date First Approved to Provide Medicare and Medicaid Services":
            | string
            | null;
          "Geocoding Footnote": string | null;
          "Health Inspection Rating": string | null;
          "Health Inspection Rating Footnote": string | null;
          Latitude: string | null;
          "Legal Business Name": string | null;
          Location: string | null;
          "Long-Stay QM Rating": string | null;
          "Long-Stay QM Rating Footnote": string | null;
          Longitude: string | null;
          "Most Recent Health Inspection More Than 2 Years Ago": string | null;
          "Number of administrators who have left the nursing home":
            | string
            | null;
          "Number of Certified Beds": string | null;
          "Number of Citations from Infection Control Inspections":
            | string
            | null;
          "Number of Facility Reported Incidents": string | null;
          "Number of Fines": string | null;
          "Number of Payment Denials": string | null;
          "Number of Substantiated Complaints": string | null;
          "Nursing Case-Mix Index": string | null;
          "Nursing Case-Mix Index Ratio": string | null;
          "Overall Rating": string | null;
          "Overall Rating Footnote": string | null;
          "Ownership Type": string | null;
          "Physical Therapist Staffing Footnote": string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Changed Ownership in Last 12 Months": string | null;
          "Provider Name": string | null;
          "Provider Resides in Hospital": string | null;
          "Provider SSA County Code": string | null;
          "Provider Type": string | null;
          "QM Rating": string | null;
          "QM Rating Footnote": string | null;
          "Rating Cycle 1 Health Deficiency Score": string | null;
          "Rating Cycle 1 Health Revisit Score": string | null;
          "Rating Cycle 1 Number of Complaint Health Deficiencies":
            | string
            | null;
          "Rating Cycle 1 Number of Health Revisits": string | null;
          "Rating Cycle 1 Number of Standard Health Deficiencies":
            | string
            | null;
          "Rating Cycle 1 Standard Survey Health Date": string | null;
          "Rating Cycle 1 Total Health Score": string | null;
          "Rating Cycle 1 Total Number of Health Deficiencies": string | null;
          "Rating Cycle 2 Health Deficiency Score": string | null;
          "Rating Cycle 2 Health Revisit Score": string | null;
          "Rating Cycle 2 Number of Complaint Health Deficiencies":
            | string
            | null;
          "Rating Cycle 2 Number of Health Revisits": string | null;
          "Rating Cycle 2 Number of Standard Health Deficiencies":
            | string
            | null;
          "Rating Cycle 2 Standard Health Survey Date": string | null;
          "Rating Cycle 2 Total Health Score": string | null;
          "Rating Cycle 2 Total Number of Health Deficiencies": string | null;
          "Rating Cycle 3 Health Deficiency Score": string | null;
          "Rating Cycle 3 Health Revisit Score": string | null;
          "Rating Cycle 3 Number of Complaint Health Deficiencies":
            | string
            | null;
          "Rating Cycle 3 Number of Health Revisits": string | null;
          "Rating Cycle 3 Number of Standard Health Deficiencies":
            | string
            | null;
          "Rating Cycle 3 Standard Health Survey Date": string | null;
          "Rating Cycle 3 Total Health Score": string | null;
          "Rating Cycle 3 Total Number of Health Deficiencies": string | null;
          "Registered Nurse hours per resident per day on the weekend":
            | string
            | null;
          "Registered Nurse turnover": string | null;
          "Registered Nurse turnover footnote": string | null;
          "Reported Licensed Staffing Hours per Resident per Day":
            | string
            | null;
          "Reported LPN Staffing Hours per Resident per Day": string | null;
          "Reported Nurse Aide Staffing Hours per Resident per Day":
            | string
            | null;
          "Reported Physical Therapist Staffing Hours per Resident Per Day":
            | string
            | null;
          "Reported RN Staffing Hours per Resident per Day": string | null;
          "Reported Staffing Footnote": string | null;
          "Reported Total Nurse Staffing Hours per Resident per Day":
            | string
            | null;
          "Short-Stay QM Rating": string | null;
          "Short-Stay QM Rating Footnote": string | null;
          "Special Focus Status": string | null;
          "Staffing Rating": string | null;
          "Staffing Rating Footnote": string | null;
          State: string | null;
          "Telephone Number": string | null;
          "Total Amount of Fines in Dollars": string | null;
          "Total number of nurse staff hours per resident per day on the w":
            | string
            | null;
          "Total Number of Penalties": string | null;
          "Total nursing staff turnover": string | null;
          "Total nursing staff turnover footnote": string | null;
          "Total Weighted Health Survey Score": string | null;
          "With a Resident and Family Council": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Abuse Icon"?: string | null;
          "Adjusted LPN Staffing Hours per Resident per Day"?: string | null;
          "Adjusted Nurse Aide Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Adjusted RN Staffing Hours per Resident per Day"?: string | null;
          "Adjusted Total Nurse Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Adjusted Weekend Total Nurse Staffing Hours per Resident per Da"?:
            | string
            | null;
          "Administrator turnover footnote"?: string | null;
          "Affiliated Entity ID"?: string | null;
          "Affiliated Entity Name"?: string | null;
          "Automatic Sprinkler Systems in All Required Areas"?: string | null;
          "Average Number of Residents per Day"?: string | null;
          "Average Number of Residents per Day Footnote"?: string | null;
          "Case-Mix LPN Staffing Hours per Resident per Day"?: string | null;
          "Case-Mix Nurse Aide Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Case-Mix RN Staffing Hours per Resident per Day"?: string | null;
          "Case-Mix Total Nurse Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Case-Mix Weekend Total Nurse Staffing Hours per Resident per Da"?:
            | string
            | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Continuing Care Retirement Community"?: string | null;
          "County/Parish"?: string | null;
          "Date First Approved to Provide Medicare and Medicaid Services"?:
            | string
            | null;
          "Geocoding Footnote"?: string | null;
          "Health Inspection Rating"?: string | null;
          "Health Inspection Rating Footnote"?: string | null;
          Latitude?: string | null;
          "Legal Business Name"?: string | null;
          Location?: string | null;
          "Long-Stay QM Rating"?: string | null;
          "Long-Stay QM Rating Footnote"?: string | null;
          Longitude?: string | null;
          "Most Recent Health Inspection More Than 2 Years Ago"?: string | null;
          "Number of administrators who have left the nursing home"?:
            | string
            | null;
          "Number of Certified Beds"?: string | null;
          "Number of Citations from Infection Control Inspections"?:
            | string
            | null;
          "Number of Facility Reported Incidents"?: string | null;
          "Number of Fines"?: string | null;
          "Number of Payment Denials"?: string | null;
          "Number of Substantiated Complaints"?: string | null;
          "Nursing Case-Mix Index"?: string | null;
          "Nursing Case-Mix Index Ratio"?: string | null;
          "Overall Rating"?: string | null;
          "Overall Rating Footnote"?: string | null;
          "Ownership Type"?: string | null;
          "Physical Therapist Staffing Footnote"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Changed Ownership in Last 12 Months"?: string | null;
          "Provider Name"?: string | null;
          "Provider Resides in Hospital"?: string | null;
          "Provider SSA County Code"?: string | null;
          "Provider Type"?: string | null;
          "QM Rating"?: string | null;
          "QM Rating Footnote"?: string | null;
          "Rating Cycle 1 Health Deficiency Score"?: string | null;
          "Rating Cycle 1 Health Revisit Score"?: string | null;
          "Rating Cycle 1 Number of Complaint Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 1 Number of Health Revisits"?: string | null;
          "Rating Cycle 1 Number of Standard Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 1 Standard Survey Health Date"?: string | null;
          "Rating Cycle 1 Total Health Score"?: string | null;
          "Rating Cycle 1 Total Number of Health Deficiencies"?: string | null;
          "Rating Cycle 2 Health Deficiency Score"?: string | null;
          "Rating Cycle 2 Health Revisit Score"?: string | null;
          "Rating Cycle 2 Number of Complaint Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 2 Number of Health Revisits"?: string | null;
          "Rating Cycle 2 Number of Standard Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 2 Standard Health Survey Date"?: string | null;
          "Rating Cycle 2 Total Health Score"?: string | null;
          "Rating Cycle 2 Total Number of Health Deficiencies"?: string | null;
          "Rating Cycle 3 Health Deficiency Score"?: string | null;
          "Rating Cycle 3 Health Revisit Score"?: string | null;
          "Rating Cycle 3 Number of Complaint Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 3 Number of Health Revisits"?: string | null;
          "Rating Cycle 3 Number of Standard Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 3 Standard Health Survey Date"?: string | null;
          "Rating Cycle 3 Total Health Score"?: string | null;
          "Rating Cycle 3 Total Number of Health Deficiencies"?: string | null;
          "Registered Nurse hours per resident per day on the weekend"?:
            | string
            | null;
          "Registered Nurse turnover"?: string | null;
          "Registered Nurse turnover footnote"?: string | null;
          "Reported Licensed Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Reported LPN Staffing Hours per Resident per Day"?: string | null;
          "Reported Nurse Aide Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Reported Physical Therapist Staffing Hours per Resident Per Day"?:
            | string
            | null;
          "Reported RN Staffing Hours per Resident per Day"?: string | null;
          "Reported Staffing Footnote"?: string | null;
          "Reported Total Nurse Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Short-Stay QM Rating"?: string | null;
          "Short-Stay QM Rating Footnote"?: string | null;
          "Special Focus Status"?: string | null;
          "Staffing Rating"?: string | null;
          "Staffing Rating Footnote"?: string | null;
          State?: string | null;
          "Telephone Number"?: string | null;
          "Total Amount of Fines in Dollars"?: string | null;
          "Total number of nurse staff hours per resident per day on the w"?:
            | string
            | null;
          "Total Number of Penalties"?: string | null;
          "Total nursing staff turnover"?: string | null;
          "Total nursing staff turnover footnote"?: string | null;
          "Total Weighted Health Survey Score"?: string | null;
          "With a Resident and Family Council"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Abuse Icon"?: string | null;
          "Adjusted LPN Staffing Hours per Resident per Day"?: string | null;
          "Adjusted Nurse Aide Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Adjusted RN Staffing Hours per Resident per Day"?: string | null;
          "Adjusted Total Nurse Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Adjusted Weekend Total Nurse Staffing Hours per Resident per Da"?:
            | string
            | null;
          "Administrator turnover footnote"?: string | null;
          "Affiliated Entity ID"?: string | null;
          "Affiliated Entity Name"?: string | null;
          "Automatic Sprinkler Systems in All Required Areas"?: string | null;
          "Average Number of Residents per Day"?: string | null;
          "Average Number of Residents per Day Footnote"?: string | null;
          "Case-Mix LPN Staffing Hours per Resident per Day"?: string | null;
          "Case-Mix Nurse Aide Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Case-Mix RN Staffing Hours per Resident per Day"?: string | null;
          "Case-Mix Total Nurse Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Case-Mix Weekend Total Nurse Staffing Hours per Resident per Da"?:
            | string
            | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Continuing Care Retirement Community"?: string | null;
          "County/Parish"?: string | null;
          "Date First Approved to Provide Medicare and Medicaid Services"?:
            | string
            | null;
          "Geocoding Footnote"?: string | null;
          "Health Inspection Rating"?: string | null;
          "Health Inspection Rating Footnote"?: string | null;
          Latitude?: string | null;
          "Legal Business Name"?: string | null;
          Location?: string | null;
          "Long-Stay QM Rating"?: string | null;
          "Long-Stay QM Rating Footnote"?: string | null;
          Longitude?: string | null;
          "Most Recent Health Inspection More Than 2 Years Ago"?: string | null;
          "Number of administrators who have left the nursing home"?:
            | string
            | null;
          "Number of Certified Beds"?: string | null;
          "Number of Citations from Infection Control Inspections"?:
            | string
            | null;
          "Number of Facility Reported Incidents"?: string | null;
          "Number of Fines"?: string | null;
          "Number of Payment Denials"?: string | null;
          "Number of Substantiated Complaints"?: string | null;
          "Nursing Case-Mix Index"?: string | null;
          "Nursing Case-Mix Index Ratio"?: string | null;
          "Overall Rating"?: string | null;
          "Overall Rating Footnote"?: string | null;
          "Ownership Type"?: string | null;
          "Physical Therapist Staffing Footnote"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Changed Ownership in Last 12 Months"?: string | null;
          "Provider Name"?: string | null;
          "Provider Resides in Hospital"?: string | null;
          "Provider SSA County Code"?: string | null;
          "Provider Type"?: string | null;
          "QM Rating"?: string | null;
          "QM Rating Footnote"?: string | null;
          "Rating Cycle 1 Health Deficiency Score"?: string | null;
          "Rating Cycle 1 Health Revisit Score"?: string | null;
          "Rating Cycle 1 Number of Complaint Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 1 Number of Health Revisits"?: string | null;
          "Rating Cycle 1 Number of Standard Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 1 Standard Survey Health Date"?: string | null;
          "Rating Cycle 1 Total Health Score"?: string | null;
          "Rating Cycle 1 Total Number of Health Deficiencies"?: string | null;
          "Rating Cycle 2 Health Deficiency Score"?: string | null;
          "Rating Cycle 2 Health Revisit Score"?: string | null;
          "Rating Cycle 2 Number of Complaint Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 2 Number of Health Revisits"?: string | null;
          "Rating Cycle 2 Number of Standard Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 2 Standard Health Survey Date"?: string | null;
          "Rating Cycle 2 Total Health Score"?: string | null;
          "Rating Cycle 2 Total Number of Health Deficiencies"?: string | null;
          "Rating Cycle 3 Health Deficiency Score"?: string | null;
          "Rating Cycle 3 Health Revisit Score"?: string | null;
          "Rating Cycle 3 Number of Complaint Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 3 Number of Health Revisits"?: string | null;
          "Rating Cycle 3 Number of Standard Health Deficiencies"?:
            | string
            | null;
          "Rating Cycle 3 Standard Health Survey Date"?: string | null;
          "Rating Cycle 3 Total Health Score"?: string | null;
          "Rating Cycle 3 Total Number of Health Deficiencies"?: string | null;
          "Registered Nurse hours per resident per day on the weekend"?:
            | string
            | null;
          "Registered Nurse turnover"?: string | null;
          "Registered Nurse turnover footnote"?: string | null;
          "Reported Licensed Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Reported LPN Staffing Hours per Resident per Day"?: string | null;
          "Reported Nurse Aide Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Reported Physical Therapist Staffing Hours per Resident Per Day"?:
            | string
            | null;
          "Reported RN Staffing Hours per Resident per Day"?: string | null;
          "Reported Staffing Footnote"?: string | null;
          "Reported Total Nurse Staffing Hours per Resident per Day"?:
            | string
            | null;
          "Short-Stay QM Rating"?: string | null;
          "Short-Stay QM Rating Footnote"?: string | null;
          "Special Focus Status"?: string | null;
          "Staffing Rating"?: string | null;
          "Staffing Rating Footnote"?: string | null;
          State?: string | null;
          "Telephone Number"?: string | null;
          "Total Amount of Fines in Dollars"?: string | null;
          "Total number of nurse staff hours per resident per day on the w"?:
            | string
            | null;
          "Total Number of Penalties"?: string | null;
          "Total nursing staff turnover"?: string | null;
          "Total nursing staff turnover footnote"?: string | null;
          "Total Weighted Health Survey Score"?: string | null;
          "With a Resident and Family Council"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_quality_msr_claims: {
        Row: {
          "Adjusted Score": string | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Expected Score": string | null;
          "Footnote for Score": string | null;
          Location: string | null;
          "Measure Code": string | null;
          "Measure Description": string | null;
          "Measure Period": string | null;
          "Observed Score": string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          "Resident type": string | null;
          State: string | null;
          "Used in Quality Measure Five Star Rating": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Adjusted Score"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Expected Score"?: string | null;
          "Footnote for Score"?: string | null;
          Location?: string | null;
          "Measure Code"?: string | null;
          "Measure Description"?: string | null;
          "Measure Period"?: string | null;
          "Observed Score"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Resident type"?: string | null;
          State?: string | null;
          "Used in Quality Measure Five Star Rating"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Adjusted Score"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Expected Score"?: string | null;
          "Footnote for Score"?: string | null;
          Location?: string | null;
          "Measure Code"?: string | null;
          "Measure Description"?: string | null;
          "Measure Period"?: string | null;
          "Observed Score"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Resident type"?: string | null;
          State?: string | null;
          "Used in Quality Measure Five Star Rating"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_quality_msr_mds: {
        Row: {
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Footnote for Four Quarter Average Score": string | null;
          "Footnote for Q1 Measure Score": string | null;
          "Footnote for Q2 Measure Score": string | null;
          "Footnote for Q3 Measure Score": string | null;
          "Footnote for Q4 Measure Score": string | null;
          "Four Quarter Average Score": string | null;
          Location: string | null;
          "Measure Code": string | null;
          "Measure Description": string | null;
          "Measure Period": string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          "Q1 Measure Score": string | null;
          "Q2 Measure Score": string | null;
          "Q3 Measure Score": string | null;
          "Q4 Measure Score": string | null;
          "Resident type": string | null;
          State: string | null;
          "Used in Quality Measure Five Star Rating": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Footnote for Four Quarter Average Score"?: string | null;
          "Footnote for Q1 Measure Score"?: string | null;
          "Footnote for Q2 Measure Score"?: string | null;
          "Footnote for Q3 Measure Score"?: string | null;
          "Footnote for Q4 Measure Score"?: string | null;
          "Four Quarter Average Score"?: string | null;
          Location?: string | null;
          "Measure Code"?: string | null;
          "Measure Description"?: string | null;
          "Measure Period"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Q1 Measure Score"?: string | null;
          "Q2 Measure Score"?: string | null;
          "Q3 Measure Score"?: string | null;
          "Q4 Measure Score"?: string | null;
          "Resident type"?: string | null;
          State?: string | null;
          "Used in Quality Measure Five Star Rating"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Footnote for Four Quarter Average Score"?: string | null;
          "Footnote for Q1 Measure Score"?: string | null;
          "Footnote for Q2 Measure Score"?: string | null;
          "Footnote for Q3 Measure Score"?: string | null;
          "Footnote for Q4 Measure Score"?: string | null;
          "Four Quarter Average Score"?: string | null;
          Location?: string | null;
          "Measure Code"?: string | null;
          "Measure Description"?: string | null;
          "Measure Period"?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "Q1 Measure Score"?: string | null;
          "Q2 Measure Score"?: string | null;
          "Q3 Measure Score"?: string | null;
          "Q4 Measure Score"?: string | null;
          "Resident type"?: string | null;
          State?: string | null;
          "Used in Quality Measure Five Star Rating"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_snf_qrp: {
        Row: {
          "Address Line 1": string | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "CMS Region": string | null;
          "County/Parish": string | null;
          "End Date": string | null;
          Footnote: string | null;
          LOCATION1: string | null;
          "Measure Code": string | null;
          "Measure Date Range": string | null;
          "Provider Name": string | null;
          Score: string | null;
          "Start Date": string | null;
          State: string | null;
          "Telephone Number": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Address Line 1"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "CMS Region"?: string | null;
          "County/Parish"?: string | null;
          "End Date"?: string | null;
          Footnote?: string | null;
          LOCATION1?: string | null;
          "Measure Code"?: string | null;
          "Measure Date Range"?: string | null;
          "Provider Name"?: string | null;
          Score?: string | null;
          "Start Date"?: string | null;
          State?: string | null;
          "Telephone Number"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Address Line 1"?: string | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "CMS Region"?: string | null;
          "County/Parish"?: string | null;
          "End Date"?: string | null;
          Footnote?: string | null;
          LOCATION1?: string | null;
          "Measure Code"?: string | null;
          "Measure Date Range"?: string | null;
          "Provider Name"?: string | null;
          Score?: string | null;
          "Start Date"?: string | null;
          State?: string | null;
          "Telephone Number"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_snf_vbp: {
        Row: {
          "Achievement Score": string | null;
          "Baseline Period: FY 2019 Risk-Standardized Readmission Rate":
            | string
            | null;
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Footnote -- Achievement Score": string | null;
          "Footnote -- Baseline Period: FY 2019 Risk-Standardized Readmiss":
            | string
            | null;
          "Footnote -- Improvement Score": string | null;
          "Footnote -- Incentive Payment Multiplier": string | null;
          "Footnote -- Performance Period: FY 2023 Risk-Standardized Readm":
            | string
            | null;
          "Footnote -- Performance Score": string | null;
          "Footnote -- SNF VBP Program Ranking": string | null;
          "Improvement Score": string | null;
          "Incentive Payment Multiplier": string | null;
          "Performance Period: FY 2023 Risk-Standardized Readmission Rate":
            | string
            | null;
          "Performance Score": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          "SNF VBP Program Ranking": string | null;
          State: string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "Achievement Score"?: string | null;
          "Baseline Period: FY 2019 Risk-Standardized Readmission Rate"?:
            | string
            | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Footnote -- Achievement Score"?: string | null;
          "Footnote -- Baseline Period: FY 2019 Risk-Standardized Readmiss"?:
            | string
            | null;
          "Footnote -- Improvement Score"?: string | null;
          "Footnote -- Incentive Payment Multiplier"?: string | null;
          "Footnote -- Performance Period: FY 2023 Risk-Standardized Readm"?:
            | string
            | null;
          "Footnote -- Performance Score"?: string | null;
          "Footnote -- SNF VBP Program Ranking"?: string | null;
          "Improvement Score"?: string | null;
          "Incentive Payment Multiplier"?: string | null;
          "Performance Period: FY 2023 Risk-Standardized Readmission Rate"?:
            | string
            | null;
          "Performance Score"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "SNF VBP Program Ranking"?: string | null;
          State?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "Achievement Score"?: string | null;
          "Baseline Period: FY 2019 Risk-Standardized Readmission Rate"?:
            | string
            | null;
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Footnote -- Achievement Score"?: string | null;
          "Footnote -- Baseline Period: FY 2019 Risk-Standardized Readmiss"?:
            | string
            | null;
          "Footnote -- Improvement Score"?: string | null;
          "Footnote -- Incentive Payment Multiplier"?: string | null;
          "Footnote -- Performance Period: FY 2023 Risk-Standardized Readm"?:
            | string
            | null;
          "Footnote -- Performance Score"?: string | null;
          "Footnote -- SNF VBP Program Ranking"?: string | null;
          "Improvement Score"?: string | null;
          "Incentive Payment Multiplier"?: string | null;
          "Performance Period: FY 2023 Risk-Standardized Readmission Rate"?:
            | string
            | null;
          "Performance Score"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          "SNF VBP Program Ranking"?: string | null;
          State?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
      staging_survey_summary: {
        Row: {
          "City/Town": string | null;
          "CMS Certification Number (CCN)": string | null;
          "Count of Administration Deficiencies": string | null;
          "Count of Automatic Sprinkler Systems Deficiencies": string | null;
          "Count of Construction Deficiencies": string | null;
          "Count of Corridor Walls and Doors Deficiencies": string | null;
          "Count of Egress Deficiencies": string | null;
          "Count of Electrical Deficiencies": string | null;
          "Count of Emergency Plans and Fire Drills Deficiencies":
            | string
            | null;
          "Count of Emergency Preparedness Deficiencies": string | null;
          "Count of Environmental Deficiencies": string | null;
          "Count of Fire Alarm Systems Deficiencies": string | null;
          "Count of Freedom from Abuse and Neglect and Exploitation Defici":
            | string
            | null;
          "Count of Gas and Vacuum and Electrical Systems Deficiencies":
            | string
            | null;
          "Count of Hazardous Area Deficiencies": string | null;
          "Count of Illumination and Emergency Power Deficiencies":
            | string
            | null;
          "Count of Infection Control Deficiencies": string | null;
          "Count of Interior Deficiencies": string | null;
          "Count of Laboratories Deficiencies": string | null;
          "Count of Medical Gases and Anaesthetizing Areas Deficiencies":
            | string
            | null;
          "Count of Miscellaneous Deficiencies": string | null;
          "Count of Nursing and Physician Services Deficiencies": string | null;
          "Count of Nutrition and Dietary Deficiencies": string | null;
          "Count of Pharmacy Service Deficiencies": string | null;
          "Count of Quality of Life and Care Deficiencies": string | null;
          "Count of Resident Assessment and Care Planning Deficiencies":
            | string
            | null;
          "Count of Resident Rights Deficiencies": string | null;
          "Count of Services Deficiencies": string | null;
          "Count of Smoke Deficiencies": string | null;
          "Count of Smoking Regulations Deficiencies": string | null;
          "Fire Safety Survey Date": string | null;
          "Health Survey Date": string | null;
          "Inspection Cycle": string | null;
          Location: string | null;
          "Processing Date": string | null;
          "Provider Address": string | null;
          "Provider Name": string | null;
          State: string | null;
          "Total Number of Fire Safety Deficiencies": string | null;
          "Total Number of Health Deficiencies": string | null;
          "ZIP Code": string | null;
        };
        Insert: {
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Count of Administration Deficiencies"?: string | null;
          "Count of Automatic Sprinkler Systems Deficiencies"?: string | null;
          "Count of Construction Deficiencies"?: string | null;
          "Count of Corridor Walls and Doors Deficiencies"?: string | null;
          "Count of Egress Deficiencies"?: string | null;
          "Count of Electrical Deficiencies"?: string | null;
          "Count of Emergency Plans and Fire Drills Deficiencies"?:
            | string
            | null;
          "Count of Emergency Preparedness Deficiencies"?: string | null;
          "Count of Environmental Deficiencies"?: string | null;
          "Count of Fire Alarm Systems Deficiencies"?: string | null;
          "Count of Freedom from Abuse and Neglect and Exploitation Defici"?:
            | string
            | null;
          "Count of Gas and Vacuum and Electrical Systems Deficiencies"?:
            | string
            | null;
          "Count of Hazardous Area Deficiencies"?: string | null;
          "Count of Illumination and Emergency Power Deficiencies"?:
            | string
            | null;
          "Count of Infection Control Deficiencies"?: string | null;
          "Count of Interior Deficiencies"?: string | null;
          "Count of Laboratories Deficiencies"?: string | null;
          "Count of Medical Gases and Anaesthetizing Areas Deficiencies"?:
            | string
            | null;
          "Count of Miscellaneous Deficiencies"?: string | null;
          "Count of Nursing and Physician Services Deficiencies"?:
            | string
            | null;
          "Count of Nutrition and Dietary Deficiencies"?: string | null;
          "Count of Pharmacy Service Deficiencies"?: string | null;
          "Count of Quality of Life and Care Deficiencies"?: string | null;
          "Count of Resident Assessment and Care Planning Deficiencies"?:
            | string
            | null;
          "Count of Resident Rights Deficiencies"?: string | null;
          "Count of Services Deficiencies"?: string | null;
          "Count of Smoke Deficiencies"?: string | null;
          "Count of Smoking Regulations Deficiencies"?: string | null;
          "Fire Safety Survey Date"?: string | null;
          "Health Survey Date"?: string | null;
          "Inspection Cycle"?: string | null;
          Location?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          State?: string | null;
          "Total Number of Fire Safety Deficiencies"?: string | null;
          "Total Number of Health Deficiencies"?: string | null;
          "ZIP Code"?: string | null;
        };
        Update: {
          "City/Town"?: string | null;
          "CMS Certification Number (CCN)"?: string | null;
          "Count of Administration Deficiencies"?: string | null;
          "Count of Automatic Sprinkler Systems Deficiencies"?: string | null;
          "Count of Construction Deficiencies"?: string | null;
          "Count of Corridor Walls and Doors Deficiencies"?: string | null;
          "Count of Egress Deficiencies"?: string | null;
          "Count of Electrical Deficiencies"?: string | null;
          "Count of Emergency Plans and Fire Drills Deficiencies"?:
            | string
            | null;
          "Count of Emergency Preparedness Deficiencies"?: string | null;
          "Count of Environmental Deficiencies"?: string | null;
          "Count of Fire Alarm Systems Deficiencies"?: string | null;
          "Count of Freedom from Abuse and Neglect and Exploitation Defici"?:
            | string
            | null;
          "Count of Gas and Vacuum and Electrical Systems Deficiencies"?:
            | string
            | null;
          "Count of Hazardous Area Deficiencies"?: string | null;
          "Count of Illumination and Emergency Power Deficiencies"?:
            | string
            | null;
          "Count of Infection Control Deficiencies"?: string | null;
          "Count of Interior Deficiencies"?: string | null;
          "Count of Laboratories Deficiencies"?: string | null;
          "Count of Medical Gases and Anaesthetizing Areas Deficiencies"?:
            | string
            | null;
          "Count of Miscellaneous Deficiencies"?: string | null;
          "Count of Nursing and Physician Services Deficiencies"?:
            | string
            | null;
          "Count of Nutrition and Dietary Deficiencies"?: string | null;
          "Count of Pharmacy Service Deficiencies"?: string | null;
          "Count of Quality of Life and Care Deficiencies"?: string | null;
          "Count of Resident Assessment and Care Planning Deficiencies"?:
            | string
            | null;
          "Count of Resident Rights Deficiencies"?: string | null;
          "Count of Services Deficiencies"?: string | null;
          "Count of Smoke Deficiencies"?: string | null;
          "Count of Smoking Regulations Deficiencies"?: string | null;
          "Fire Safety Survey Date"?: string | null;
          "Health Survey Date"?: string | null;
          "Inspection Cycle"?: string | null;
          Location?: string | null;
          "Processing Date"?: string | null;
          "Provider Address"?: string | null;
          "Provider Name"?: string | null;
          State?: string | null;
          "Total Number of Fire Safety Deficiencies"?: string | null;
          "Total Number of Health Deficiencies"?: string | null;
          "ZIP Code"?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      batch_match_facilities: {
        Args: {
          p_exclude_closed?: boolean;
          p_facility_type?: string;
          p_force_rematch?: boolean;
          p_limit?: number;
        };
        Returns: {
          slug: string;
          facility_name: string;
          matched: boolean;
          error_message: string;
          distance_meters: number;
          match_confidence: string;
          cms_ccn: string;
        }[];
      };
      calculate_facility_distance: {
        Args: { ccn1: string; ccn2: string };
        Returns: Json;
      };
      check_ccn_conflicts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          al_slug: string;
          al_name: string;
          issue: string;
          snf_name: string;
          ccn: string;
          snf_slug: string;
        }[];
      };
      compare_facilities: {
        Args: { ccn1: string; ccn2: string };
        Returns: Json;
      };
      enrich_al_facilities_pilot: {
        Args: { p_dry_run?: boolean; p_limit?: number };
        Returns: {
          message: string;
          slug: string;
          facility_name: string;
          matched: boolean;
          ccn: string;
          confidence: string;
          distance_meters: number;
          name_similarity: number;
        }[];
      };
      enrich_facilities_with_cms_data: {
        Args: {
          p_batch_size?: number;
          p_dry_run?: boolean;
          p_exclude_closed?: boolean;
          p_facility_type?: string;
          p_use_v2?: boolean;
        };
        Returns: Json;
      };
      find_al_cms_colocation_candidates: {
        Args: { p_limit?: number };
        Returns: {
          cms_name: string;
          already_matched_to_snf: boolean;
          name_similarity: number;
          distance_meters: number;
          slug: string;
          potential_ccn: string;
          address_state: string;
          address_city: string;
          facility_name: string;
        }[];
      };
      get_all_facility_measures: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_cms_enrichment_stats: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_facilities_within_distance: {
        Args: {
          center_lat: number;
          center_lon: number;
          max_distance_meters: number;
        };
        Returns: {
          longitude: number;
          latitude: number;
          overall_rating: number;
          zip: string;
          state: string;
          city: string;
          address: string;
          distance_meters: number;
          provider_name: string;
          ccn: string;
        }[];
      };
      get_facility_complete_profile: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_facility_overview: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_health_citations: {
        Args: { p_ccn: string; p_days_back?: number };
        Returns: Json;
      };
      get_measure_description: {
        Args: { p_measure_code: string };
        Returns: Json;
      };
      get_ownership: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_penalties: {
        Args: { p_ccn: string; p_years_back?: number };
        Returns: Json;
      };
      get_quality_measures_enhanced: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_recent_citations_summary: {
        Args: { p_ccn: string; p_months_back?: number };
        Returns: Json;
      };
      get_snf_qrp_measures: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_snf_vbp_data: {
        Args: { p_ccn: string };
        Returns: Json;
      };
      get_state_statistics: {
        Args: { p_state: string };
        Returns: Json;
      };
      get_survey_summary: {
        Args: { p_ccn: string; p_inspection_cycle?: number };
        Returns: Json;
      };
      match_al_facility_exploratory: {
        Args: { p_max_distance_meters?: number; p_slug: string };
        Returns: Json;
      };
      match_and_enrich_al_facility: {
        Args: {
          p_max_distance_meters?: number;
          p_min_name_similarity?: number;
          p_slug: string;
        };
        Returns: Json;
      };
      match_and_enrich_facility: {
        Args: {
          p_facility_name: string;
          p_latitude: number;
          p_longitude: number;
          p_max_distance_meters?: number;
          p_slug: string;
          p_state: string;
        };
        Returns: Json;
      };
      match_and_enrich_facility_v2: {
        Args: {
          p_facility_name: string;
          p_latitude: number;
          p_longitude: number;
          p_max_distance_meters?: number;
          p_slug: string;
          p_state: string;
        };
        Returns: Json;
      };
      match_facility_adaptive: {
        Args: {
          initial_radius?: number;
          input_lat: number;
          input_lon: number;
          input_name?: string;
          max_radius?: number;
        };
        Returns: Json;
      };
      match_facility_by_location: {
        Args: {
          input_lat: number;
          input_lon: number;
          input_name?: string;
          max_distance_meters?: number;
        };
        Returns: Json;
      };
      normalize_address: {
        Args: { address_text: string };
        Returns: string;
      };
      normalize_address_components: {
        Args: { city: string; state: string; street: string; zip_code: string };
        Returns: string;
      };
      search_facilities: {
        Args: {
          lat: number;
          lon: number;
          radius_miles?: number;
          search_query?: string;
        };
        Returns: {
          telephone_number: string;
          distance_miles: number;
          name_similarity: number;
          match_score: number;
          ccn: string;
          provider_name: string;
          provider_address: string;
          city_town: string;
          state: string;
          zip_code: string;
          overall_rating: number;
        }[];
      };
      search_facilities_by_coordinates: {
        Args: { lat: number; lon: number; use_tiers?: boolean };
        Returns: Json;
      };
      search_facilities_by_location: {
        Args: { lat: number; lon: number; radius_miles?: number };
        Returns: {
          zip_code: string;
          state: string;
          city_town: string;
          provider_address: string;
          provider_name: string;
          ccn: string;
          distance_miles: number;
          latitude: number;
          longitude: number;
          telephone_number: string;
          overall_rating: number;
        }[];
      };
      translate_measure_codes: {
        Args: { measures_json: Json };
        Returns: Json;
      };
      update_enrichments_with_cms_data: {
        Args: { p_match_result: Json; p_slug: string };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  enriched: {
    Tables: {
      facilities: {
        Row: {
          address_city: string;
          address_full: string;
          address_state: string;
          address_state_long: string | null;
          address_street: string;
          address_zip_code: string;
          cms: Json | null;
          cms_ccn: string | null;
          cms_match_confidence: string | null;
          cms_match_distance_meters: number | null;
          created_at: string | null;
          data_processed_at: string | null;
          facility_activity_features: Json | null;
          facility_amenities: Json | null;
          facility_care_services: Json | null;
          facility_cons: Json | null;
          facility_description_long: string | null;
          facility_description_short: string | null;
          facility_dining_features: Json | null;
          facility_faqs: Json | null;
          facility_images: Json | null;
          facility_name: string;
          facility_pets_allowed: Json | null;
          facility_pros: Json | null;
          facility_type: string;
          google: Json | null;
          google_business_status: string | null;
          google_photos: Json | null;
          google_reviews: Json | null;
          has_cms_data: boolean | null;
          id: string;
          is_operational: boolean | null;
          latitude: number;
          location: unknown | null;
          location_source: string;
          longitude: number;
          number_of_reviews: number | null;
          overall_rating: number | null;
          phone_number: string;
          price_range_max: number | null;
          price_range_min: number | null;
          slug: string;
          source_slug: string;
          types_of_care: Json | null;
          updated_at: string | null;
        };
        Insert: {
          address_city: string;
          address_full: string;
          address_state: string;
          address_state_long?: string | null;
          address_street: string;
          address_zip_code: string;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name: string;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type: string;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string;
          is_operational?: boolean | null;
          latitude: number;
          location?: unknown | null;
          location_source: string;
          longitude: number;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number: string;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug: string;
          source_slug: string;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          address_city?: string;
          address_full?: string;
          address_state?: string;
          address_state_long?: string | null;
          address_street?: string;
          address_zip_code?: string;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string;
          is_operational?: boolean | null;
          latitude?: number;
          location?: unknown | null;
          location_source?: string;
          longitude?: number;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string;
          source_slug?: string;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      cms_facilities: {
        Row: {
          address_city: string | null;
          address_full: string | null;
          address_state: string | null;
          address_state_long: string | null;
          address_street: string | null;
          address_zip_code: string | null;
          cms: Json | null;
          cms_ccn: string | null;
          cms_match_confidence: string | null;
          cms_match_distance_meters: number | null;
          created_at: string | null;
          data_processed_at: string | null;
          facility_activity_features: Json | null;
          facility_amenities: Json | null;
          facility_care_services: Json | null;
          facility_cons: Json | null;
          facility_description_long: string | null;
          facility_description_short: string | null;
          facility_dining_features: Json | null;
          facility_faqs: Json | null;
          facility_images: Json | null;
          facility_name: string | null;
          facility_pets_allowed: Json | null;
          facility_pros: Json | null;
          facility_type: string | null;
          google: Json | null;
          google_business_status: string | null;
          google_photos: Json | null;
          google_reviews: Json | null;
          has_cms_data: boolean | null;
          id: string | null;
          is_operational: boolean | null;
          latitude: number | null;
          location: unknown | null;
          location_source: string | null;
          longitude: number | null;
          number_of_reviews: number | null;
          overall_rating: number | null;
          phone_number: string | null;
          price_range_max: number | null;
          price_range_min: number | null;
          slug: string | null;
          source_slug: string | null;
          types_of_care: Json | null;
          updated_at: string | null;
        };
        Insert: {
          address_city?: string | null;
          address_full?: string | null;
          address_state?: string | null;
          address_state_long?: string | null;
          address_street?: string | null;
          address_zip_code?: string | null;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string | null;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string | null;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string | null;
          is_operational?: boolean | null;
          latitude?: number | null;
          location?: unknown | null;
          location_source?: string | null;
          longitude?: number | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string | null;
          source_slug?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          address_city?: string | null;
          address_full?: string | null;
          address_state?: string | null;
          address_state_long?: string | null;
          address_street?: string | null;
          address_zip_code?: string | null;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string | null;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string | null;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string | null;
          is_operational?: boolean | null;
          latitude?: number | null;
          location?: unknown | null;
          location_source?: string | null;
          longitude?: number | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string | null;
          source_slug?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      google_enriched_facilities: {
        Row: {
          address_city: string | null;
          address_full: string | null;
          address_state: string | null;
          address_state_long: string | null;
          address_street: string | null;
          address_zip_code: string | null;
          cms: Json | null;
          cms_ccn: string | null;
          cms_match_confidence: string | null;
          cms_match_distance_meters: number | null;
          created_at: string | null;
          data_processed_at: string | null;
          facility_activity_features: Json | null;
          facility_amenities: Json | null;
          facility_care_services: Json | null;
          facility_cons: Json | null;
          facility_description_long: string | null;
          facility_description_short: string | null;
          facility_dining_features: Json | null;
          facility_faqs: Json | null;
          facility_images: Json | null;
          facility_name: string | null;
          facility_pets_allowed: Json | null;
          facility_pros: Json | null;
          facility_type: string | null;
          google: Json | null;
          google_business_status: string | null;
          google_photos: Json | null;
          google_reviews: Json | null;
          has_cms_data: boolean | null;
          id: string | null;
          is_operational: boolean | null;
          latitude: number | null;
          location: unknown | null;
          location_source: string | null;
          longitude: number | null;
          number_of_reviews: number | null;
          overall_rating: number | null;
          phone_number: string | null;
          price_range_max: number | null;
          price_range_min: number | null;
          slug: string | null;
          source_slug: string | null;
          types_of_care: Json | null;
          updated_at: string | null;
        };
        Insert: {
          address_city?: string | null;
          address_full?: string | null;
          address_state?: string | null;
          address_state_long?: string | null;
          address_street?: string | null;
          address_zip_code?: string | null;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string | null;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string | null;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string | null;
          is_operational?: boolean | null;
          latitude?: number | null;
          location?: unknown | null;
          location_source?: string | null;
          longitude?: number | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string | null;
          source_slug?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          address_city?: string | null;
          address_full?: string | null;
          address_state?: string | null;
          address_state_long?: string | null;
          address_street?: string | null;
          address_zip_code?: string | null;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string | null;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string | null;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string | null;
          is_operational?: boolean | null;
          latitude?: number | null;
          location?: unknown | null;
          location_source?: string | null;
          longitude?: number | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string | null;
          source_slug?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      operational_facilities: {
        Row: {
          address_city: string | null;
          address_full: string | null;
          address_state: string | null;
          address_state_long: string | null;
          address_street: string | null;
          address_zip_code: string | null;
          cms: Json | null;
          cms_ccn: string | null;
          cms_match_confidence: string | null;
          cms_match_distance_meters: number | null;
          created_at: string | null;
          data_processed_at: string | null;
          facility_activity_features: Json | null;
          facility_amenities: Json | null;
          facility_care_services: Json | null;
          facility_cons: Json | null;
          facility_description_long: string | null;
          facility_description_short: string | null;
          facility_dining_features: Json | null;
          facility_faqs: Json | null;
          facility_images: Json | null;
          facility_name: string | null;
          facility_pets_allowed: Json | null;
          facility_pros: Json | null;
          facility_type: string | null;
          google: Json | null;
          google_business_status: string | null;
          google_photos: Json | null;
          google_reviews: Json | null;
          has_cms_data: boolean | null;
          id: string | null;
          is_operational: boolean | null;
          latitude: number | null;
          location: unknown | null;
          location_source: string | null;
          longitude: number | null;
          number_of_reviews: number | null;
          overall_rating: number | null;
          phone_number: string | null;
          price_range_max: number | null;
          price_range_min: number | null;
          slug: string | null;
          source_slug: string | null;
          types_of_care: Json | null;
          updated_at: string | null;
        };
        Insert: {
          address_city?: string | null;
          address_full?: string | null;
          address_state?: string | null;
          address_state_long?: string | null;
          address_street?: string | null;
          address_zip_code?: string | null;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string | null;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string | null;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string | null;
          is_operational?: boolean | null;
          latitude?: number | null;
          location?: unknown | null;
          location_source?: string | null;
          longitude?: number | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string | null;
          source_slug?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          address_city?: string | null;
          address_full?: string | null;
          address_state?: string | null;
          address_state_long?: string | null;
          address_street?: string | null;
          address_zip_code?: string | null;
          cms?: Json | null;
          cms_ccn?: string | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          created_at?: string | null;
          data_processed_at?: string | null;
          facility_activity_features?: Json | null;
          facility_amenities?: Json | null;
          facility_care_services?: Json | null;
          facility_cons?: Json | null;
          facility_description_long?: string | null;
          facility_description_short?: string | null;
          facility_dining_features?: Json | null;
          facility_faqs?: Json | null;
          facility_images?: Json | null;
          facility_name?: string | null;
          facility_pets_allowed?: Json | null;
          facility_pros?: Json | null;
          facility_type?: string | null;
          google?: Json | null;
          google_business_status?: string | null;
          google_photos?: Json | null;
          google_reviews?: Json | null;
          has_cms_data?: boolean | null;
          id?: string | null;
          is_operational?: boolean | null;
          latitude?: number | null;
          location?: unknown | null;
          location_source?: string | null;
          longitude?: number | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          slug?: string | null;
          source_slug?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      analyze_cms_by_state: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      analyze_cms_rankings: {
        Args: { p_facility_type?: string; p_limit?: number; p_state?: string };
        Returns: Json;
      };
      build_amenity_comparison: {
        Args: { facility_slugs: string[] };
        Returns: Json;
      };
      build_feature_comparison: {
        Args: { facility_slugs: string[] };
        Returns: Json;
      };
      build_service_comparison: {
        Args: { facility_slugs: string[] };
        Returns: Json;
      };
      compare_facilities: {
        Args: { facility_slugs: string[] };
        Returns: Json;
      };
      extract_key_features: {
        Args: { f: Database["enriched"]["Tables"]["facilities"]["Row"] };
        Returns: Json;
      };
      find_facilities_near_point: {
        Args: {
          p_facility_type?: string;
          p_latitude: number;
          p_limit?: number;
          p_longitude: number;
          p_min_rating?: number;
          p_radius_miles?: number;
        };
        Returns: {
          distance_miles: number;
          has_cms_data: boolean;
          google_review_count: number;
          google_rating: number;
          longitude: number;
          latitude: number;
          address_full: string;
          facility_type: string;
          facility_name: string;
          facility_id: string;
        }[];
      };
      format_price_range: {
        Args: { max_price: number; min_price: number };
        Returns: string;
      };
      generate_facility_slug: {
        Args: {
          p_city: string;
          p_facility_name: string;
          p_state: string;
          p_unique_suffix?: string;
        };
        Returns: string;
      };
      get_facility_cms_data: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_facility_details: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_facility_google_data: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_facility_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          total_facilities: number;
          with_cms_data: number;
          avg_google_rating: number;
          operational_facilities: number;
          skilled_nursing_count: number;
          assisted_living_count: number;
          with_google_data: number;
        }[];
      };
      get_facility_summary: {
        Args: { facility_slugs: string[] };
        Returns: Json;
      };
      get_filter_options: {
        Args: { p_location?: Json; p_radius?: number };
        Returns: Json;
      };
      get_location_center: {
        Args: { location_type: string; location_value: string; state?: string };
        Returns: Json;
      };
      get_top_amenities: {
        Args: { amenities: Json; limit_count?: number };
        Returns: Json;
      };
      sanitize_search_input: {
        Args: { p_input: Json };
        Returns: Json;
      };
      search_area_overview: {
        Args: {
          location_type: string;
          location_value: string;
          radius_miles?: number;
          state?: string;
        };
        Returns: Json;
      };
      search_by_location: {
        Args: { params: Json };
        Returns: Json;
      };
      search_by_name: {
        Args: { p_params: Json };
        Returns: Json;
      };
      suggest_nearby_locations: {
        Args: {
          p_location_type: string;
          p_location_value: string;
          p_state?: string;
        };
        Returns: Json;
      };
      validate_search_input: {
        Args: { p_input: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  raw_data: {
    Tables: {
      cms_enrichment_backup_20250115: {
        Row: {
          backup_created_at: string | null;
          cms_ccn: string | null;
          cms_data: Json | null;
          cms_match_confidence: string | null;
          cms_match_distance_meters: number | null;
          cms_matched: boolean | null;
          cms_processed_at: string | null;
          slug: string | null;
        };
        Insert: {
          backup_created_at?: string | null;
          cms_ccn?: string | null;
          cms_data?: Json | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          cms_matched?: boolean | null;
          cms_processed_at?: string | null;
          slug?: string | null;
        };
        Update: {
          backup_created_at?: string | null;
          cms_ccn?: string | null;
          cms_data?: Json | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          cms_matched?: boolean | null;
          cms_processed_at?: string | null;
          slug?: string | null;
        };
        Relationships: [];
      };
      discarded_services_log: {
        Row: {
          created_at: string | null;
          discard_reason: string;
          discard_type: string | null;
          extracted_value: Json | null;
          facility_slug: string;
          id: number;
          migration_run_id: string | null;
          raw_service: string;
          source_type: string | null;
        };
        Insert: {
          created_at?: string | null;
          discard_reason: string;
          discard_type?: string | null;
          extracted_value?: Json | null;
          facility_slug: string;
          id?: number;
          migration_run_id?: string | null;
          raw_service: string;
          source_type?: string | null;
        };
        Update: {
          created_at?: string | null;
          discard_reason?: string;
          discard_type?: string | null;
          extracted_value?: Json | null;
          facility_slug?: string;
          id?: number;
          migration_run_id?: string | null;
          raw_service?: string;
          source_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_discarded_services_slug";
            columns: ["facility_slug"];
            isOneToOne: false;
            referencedRelation: "structured_facilities";
            referencedColumns: ["slug"];
          }
        ];
      };
      enrichments: {
        Row: {
          address_validation: Json | null;
          business_place_id: string | null;
          business_place_search_attempted_at: string | null;
          business_place_search_metadata: Json | null;
          cms_al_exploration: boolean | null;
          cms_ccn: string | null;
          cms_data: Json | null;
          cms_duplicate_group_id: string | null;
          cms_duplicate_match: boolean | null;
          cms_facility_type_mismatch: boolean | null;
          cms_is_primary_match: boolean | null;
          cms_likely_same_facility: boolean | null;
          cms_match_confidence: string | null;
          cms_match_distance_meters: number | null;
          cms_matched: boolean | null;
          cms_processed_at: string | null;
          geocoding: Json | null;
          google_photos_downloaded: Json | null;
          google_place_details: Json | null;
          google_place_neighborhood: Json | null;
          google_place_photos: Json | null;
          google_place_reviews: Json | null;
          id: number;
          last_enriched_at: string | null;
          last_place_enriched_at: string | null;
          latitude: number | null;
          longitude: number | null;
          medicare_data: Json | null;
          place_details: Json | null;
          place_enrichment_metadata: Json | null;
          slug: string;
        };
        Insert: {
          address_validation?: Json | null;
          business_place_id?: string | null;
          business_place_search_attempted_at?: string | null;
          business_place_search_metadata?: Json | null;
          cms_al_exploration?: boolean | null;
          cms_ccn?: string | null;
          cms_data?: Json | null;
          cms_duplicate_group_id?: string | null;
          cms_duplicate_match?: boolean | null;
          cms_facility_type_mismatch?: boolean | null;
          cms_is_primary_match?: boolean | null;
          cms_likely_same_facility?: boolean | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          cms_matched?: boolean | null;
          cms_processed_at?: string | null;
          geocoding?: Json | null;
          google_photos_downloaded?: Json | null;
          google_place_details?: Json | null;
          google_place_neighborhood?: Json | null;
          google_place_photos?: Json | null;
          google_place_reviews?: Json | null;
          id?: number;
          last_enriched_at?: string | null;
          last_place_enriched_at?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          medicare_data?: Json | null;
          place_details?: Json | null;
          place_enrichment_metadata?: Json | null;
          slug: string;
        };
        Update: {
          address_validation?: Json | null;
          business_place_id?: string | null;
          business_place_search_attempted_at?: string | null;
          business_place_search_metadata?: Json | null;
          cms_al_exploration?: boolean | null;
          cms_ccn?: string | null;
          cms_data?: Json | null;
          cms_duplicate_group_id?: string | null;
          cms_duplicate_match?: boolean | null;
          cms_facility_type_mismatch?: boolean | null;
          cms_is_primary_match?: boolean | null;
          cms_likely_same_facility?: boolean | null;
          cms_match_confidence?: string | null;
          cms_match_distance_meters?: number | null;
          cms_matched?: boolean | null;
          cms_processed_at?: string | null;
          geocoding?: Json | null;
          google_photos_downloaded?: Json | null;
          google_place_details?: Json | null;
          google_place_neighborhood?: Json | null;
          google_place_photos?: Json | null;
          google_place_reviews?: Json | null;
          id?: number;
          last_enriched_at?: string | null;
          last_place_enriched_at?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          medicare_data?: Json | null;
          place_details?: Json | null;
          place_enrichment_metadata?: Json | null;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_enrichments_slug";
            columns: ["slug"];
            isOneToOne: true;
            referencedRelation: "scraped_facilities";
            referencedColumns: ["slug"];
          }
        ];
      };
      facility_photos: {
        Row: {
          attribution: Json | null;
          cdn_status: string | null;
          cdn_url: string | null;
          content_type: string | null;
          download_status: string | null;
          downloaded_at: string | null;
          file_size_bytes: number | null;
          google_media_url: string | null;
          google_photo_name: string;
          height_px: number | null;
          id: number;
          local_file_path: string | null;
          size_category: string | null;
          slug: string;
          uploaded_to_cdn_at: string | null;
          width_px: number | null;
        };
        Insert: {
          attribution?: Json | null;
          cdn_status?: string | null;
          cdn_url?: string | null;
          content_type?: string | null;
          download_status?: string | null;
          downloaded_at?: string | null;
          file_size_bytes?: number | null;
          google_media_url?: string | null;
          google_photo_name: string;
          height_px?: number | null;
          id?: number;
          local_file_path?: string | null;
          size_category?: string | null;
          slug: string;
          uploaded_to_cdn_at?: string | null;
          width_px?: number | null;
        };
        Update: {
          attribution?: Json | null;
          cdn_status?: string | null;
          cdn_url?: string | null;
          content_type?: string | null;
          download_status?: string | null;
          downloaded_at?: string | null;
          file_size_bytes?: number | null;
          google_media_url?: string | null;
          google_photo_name?: string;
          height_px?: number | null;
          id?: number;
          local_file_path?: string | null;
          size_category?: string | null;
          slug?: string;
          uploaded_to_cdn_at?: string | null;
          width_px?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_facility_photos_slug";
            columns: ["slug"];
            isOneToOne: false;
            referencedRelation: "enrichments";
            referencedColumns: ["slug"];
          }
        ];
      };
      scraped_facilities: {
        Row: {
          city: string;
          created_at: string | null;
          id: number;
          markdown: string | null;
          metadata: Json | null;
          scrape_successful: boolean;
          slug: string;
          state: string;
          status_code: number | null;
          type: string;
          updated_at: string | null;
          url: string;
        };
        Insert: {
          city: string;
          created_at?: string | null;
          id?: number;
          markdown?: string | null;
          metadata?: Json | null;
          scrape_successful?: boolean;
          slug: string;
          state: string;
          status_code?: number | null;
          type: string;
          updated_at?: string | null;
          url: string;
        };
        Update: {
          city?: string;
          created_at?: string | null;
          id?: number;
          markdown?: string | null;
          metadata?: Json | null;
          scrape_successful?: boolean;
          slug?: string;
          state?: string;
          status_code?: number | null;
          type?: string;
          updated_at?: string | null;
          url?: string;
        };
        Relationships: [];
      };
      structured_facilities: {
        Row: {
          activity_features: Json | null;
          address_city: string;
          address_full: string;
          address_state: string;
          address_state_long: string | null;
          address_street: string;
          address_zip_code: string;
          amenities: Json | null;
          care_services: Json | null;
          cons: Json | null;
          description_long: string | null;
          description_short: string | null;
          dining_features: Json | null;
          facility_data: Json;
          facility_name: string;
          facility_type: string;
          faqs: Json | null;
          id: number;
          images: Json | null;
          number_of_reviews: number | null;
          overall_rating: number | null;
          overall_review_summary: string | null;
          parsed_at: string | null;
          parsing_metadata: Json | null;
          pets_allowed: Json | null;
          phone_number: string | null;
          price_range_max: number | null;
          price_range_min: number | null;
          pricing_details: Json | null;
          pros: Json | null;
          slug: string;
          source_url: string | null;
          types_of_care: Json | null;
          updated_at: string | null;
        };
        Insert: {
          activity_features?: Json | null;
          address_city: string;
          address_full: string;
          address_state: string;
          address_state_long?: string | null;
          address_street: string;
          address_zip_code: string;
          amenities?: Json | null;
          care_services?: Json | null;
          cons?: Json | null;
          description_long?: string | null;
          description_short?: string | null;
          dining_features?: Json | null;
          facility_data: Json;
          facility_name: string;
          facility_type: string;
          faqs?: Json | null;
          id?: number;
          images?: Json | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          overall_review_summary?: string | null;
          parsed_at?: string | null;
          parsing_metadata?: Json | null;
          pets_allowed?: Json | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          pricing_details?: Json | null;
          pros?: Json | null;
          slug: string;
          source_url?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          activity_features?: Json | null;
          address_city?: string;
          address_full?: string;
          address_state?: string;
          address_state_long?: string | null;
          address_street?: string;
          address_zip_code?: string;
          amenities?: Json | null;
          care_services?: Json | null;
          cons?: Json | null;
          description_long?: string | null;
          description_short?: string | null;
          dining_features?: Json | null;
          facility_data?: Json;
          facility_name?: string;
          facility_type?: string;
          faqs?: Json | null;
          id?: number;
          images?: Json | null;
          number_of_reviews?: number | null;
          overall_rating?: number | null;
          overall_review_summary?: string | null;
          parsed_at?: string | null;
          parsing_metadata?: Json | null;
          pets_allowed?: Json | null;
          phone_number?: string | null;
          price_range_max?: number | null;
          price_range_min?: number | null;
          pricing_details?: Json | null;
          pros?: Json | null;
          slug?: string;
          source_url?: string | null;
          types_of_care?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_structured_facilities_slug";
            columns: ["slug"];
            isOneToOne: true;
            referencedRelation: "scraped_facilities";
            referencedColumns: ["slug"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_photo_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          total_photos: number;
          photos_on_cdn: number;
          facilities_with_photos: number;
          photos_by_status: Json;
          photos_by_category: Json;
          avg_size_kb: number;
          total_size_mb: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
      DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] &
      DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R;
    }
    ? R
    : never
  : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I;
    }
    ? I
    : never
  : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U;
    }
    ? U
    : never
  : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never;

export const Constants = {
  cms: {
    Enums: {},
  },
  enriched: {
    Enums: {},
  },
  raw_data: {
    Enums: {},
  },
} as const;

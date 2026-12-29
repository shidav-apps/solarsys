export interface SqlDatabase {
  'dbo.Callings_Types': {
    Service_Call_Code: string; // char(2)
    Service_Call_Description: string; // char(20)
    Service_Call_Charge: boolean; // bit
    Service_Call_Type: string; // char(1)
    Maintenance_Type: string; // char(2)
    Attachement_Type: string; // char(2)
    Send_Fix_Mail: boolean; // bit
    Long_Strings: boolean; // bit
    PrintA_Form: string; // char(1)
  };
  'dbo.Customers': {
    Customer_Code: string; // char(8)
    Customer_Name: string; // char(40)
    Customer_Address: string; // char(80)
    Customer_VATCode: string; // char(10)
    Customer_ContactName: string; // char(10)
    Customer_Phone_Number: string; // char(10)
    Customer_Account_Code: string; // char(10)
    Soleg_SPC_Code: string; // char(1)
    Rivhit_Customer_Code: number; // int
    Customer_Type: string; // char(1)
    Main_Code: string; // char(8)
    Service_Group: string; // char(1)
    Daily_Report: string; // char(1)
    Monthly_Report: string; // char(1)
  };
  'dbo.Solar_Sites': {
    Site_Code: string; // char(8)
    Site_Name: string; // char(60)
    Site_Adress: string; // char(40)
    Site_Area: string; // char(2)
    Start_Tarif: number; // real
    Start_Date: Date; // datetime
    Site_Size_AC: number; // float(53)
    Total_Inverters: number; // smallint
    Site_Description: string; // char(40)
    PR_Calculation: string; // char(2)
    Soleg_SPC_Code: string; // char(1)
    Site_EPC_Code: string; // char(2)
    IEC_Contract_Number: string; // char(10)
    Electricity_Meter_Number: string; // char(10)
    IEC_District: string; // char(2)
    IEC_Area: string; // char(2)
    Site_Location: string; // char(2)
    Site_Size_DC: number; // float(53)
    Electricity_Meter_Owner: string; // char(1)
    MeterRead_Frequency: string; // char(1)
    Customer_Code: string; // char(8)
    Modules_Area: number; // float(53)
    Module_Supplier: string; // char(2)
    Module_Item_Code: string; // char(10)
    Site_Irradiance_Active: boolean; // bit
    Monitor_Active: boolean; // bit
    TrackSys_ProdExt_Percent: number; // real
    Site_Total_Modules: number; // int
    Main_Customer: string; // char(8)
    Satec_Report: boolean; // bit
    Commitment_Type: string; // char(1)
    WeekEnd_Monitor: boolean; // bit
    Site_Clean_Type: string; // char(1)
    Site_Type: string; // char(1)
  };
  'dbo.Sites_Areas': {
    Area_Code: string; // char(2)
    Area_Description: string; // char(40)
    Site_Location: string; // char(2)
    Area_Technician: string; // char(12)
  };
}

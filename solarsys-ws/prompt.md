## API Service 

3. you need to create an API service - this is the service the defines the contract between the frontend and the backend  
2. You need to also define the model entities - these will be the arguments and returned values of the API
3. You need to create some mock data so we can run the application without backend
4. You need to create mockApi implementation that uses the mock data  


I do not expect you to guess the entire API right now - but create the file and folder structure and create a rules file that explains this and explains what to do whenever a new API or model is required


## Widgets and reusable components
In the lib folder, I want you to organize some things that are urusable (maybe even in other projects). Whenever you see that a certain component requires a widget that can be reused - create one in the lib folder. 
1. Widgets are not aware of the application design tokens - they have their own internal tokens and they expose the ability to style them using tokens of their own
2. This is especially crucial for form controls, and other small repeatable elements on the screen
3. Icons are also something we should reuse. We already have some SVGs embeded in our page views and that wont do - we need to create reusable icon component that selects the SVG path according to a name it receives as input. we also need to wrap the ability to use material icons (like the table does)
4. 

